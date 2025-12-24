# AWS MemoryDB Cache

This extension adds Redis-compatible caching to your backend application using AWS MemoryDB. Infrastructure is fully managed via Terraform, integrating with your existing VPC.

## What This Does

This extension provides:
- AWS MemoryDB cluster (Redis-compatible) provisioned via Terraform
- VPC-integrated, private endpoint access
- Redis caching configuration for Spring Boot and Django
- Connection credentials stored in AWS Secrets Manager
- Local Redis container for development (Docker Compose)
- Connection pooling, SSL/TLS encryption, and password authentication

---

## Configuration Fields

### MemoryDB Node Type `memorydbNodeType`
**What it is**: The instance size for your MemoryDB cluster nodes.

**Options**:
| Type | vCPU | Memory | Monthly Cost* | Use Case |
|------|------|--------|--------------|----------|
| `db.t4g.small` | 2 | 1.37 GB | ~$22 | Dev/small prod |
| `db.t4g.medium` | 2 | 3.09 GB | ~$44 | Medium workloads |
| `db.r6g.large` | 2 | 13.07 GB | ~$130 | Production |
| `db.r6g.xlarge` | 4 | 26.32 GB | ~$260 | High memory |

*Approximate costs, may vary by region.

**When to choose**:
- **db.t4g.small**: Development, testing, small production workloads
- **db.t4g.medium**: Medium traffic applications
- **db.r6g.large**: Production with significant caching needs
- **db.r6g.xlarge**: High-memory workloads, large datasets

---

### High Availability `memorydbHighAvailability`
**What it is**: Enable a replica node for automatic failover.

**Default**: `false`

**When to enable**:
- Production environments requiring high uptime
- Mission-critical applications
- When downtime is unacceptable

**Cost impact**: Doubles the node cost (adds 1 replica per shard).

**Note**: Even without HA, MemoryDB provides durability through transaction logs stored across multiple AZs.

---

## How It Works

### Deployment Flow

1. **Terraform Apply** runs infrastructure deployment
2. **MemoryDB resources** are created:
   - Subnet group (uses existing VPC private subnets)
   - Security group (allows Redis from app servers)
   - Parameter group (Redis 7.x settings)
   - User and ACL (password authentication)
   - Cluster (the actual MemoryDB nodes)
3. **AWS Secrets Manager** stores credentials:
   - Secret name: `{projectName}/redis`
   - Automatically populated by Terraform
4. **Application** reads credentials at runtime via `init.sh`

### Terraform Resources Created

| Resource | Description |
|----------|-------------|
| `aws_memorydb_subnet_group` | Uses existing VPC private subnets |
| `aws_security_group` | Allows port 6379 from app servers |
| `aws_memorydb_parameter_group` | Redis 7.x configuration |
| `aws_memorydb_user` | Application user with password auth |
| `aws_memorydb_acl` | Access control list |
| `aws_memorydb_cluster` | The MemoryDB cluster |
| `aws_secretsmanager_secret` | Stores connection credentials |

### Runtime Configuration

Credentials are stored in AWS Secrets Manager:

**Secret**: `{projectName}/redis`

```json
{
  "REDIS_URL": "rediss://user:xxx@cluster.memorydb.region.amazonaws.com:6379",
  "REDIS_HOST": "cluster.memorydb.region.amazonaws.com",
  "REDIS_PORT": "6379",
  "REDIS_PASSWORD": "...",
  "REDIS_SSL_ENABLED": "true"
}
```

Your application's `init.sh` fetches this secret and sets environment variables before startup.

---

## Local Development

### Docker Compose (Recommended)

This extension adds a Redis service to your `docker-compose.yaml`:

```bash
# Start local Redis
docker-compose up redis

# Or start everything
docker-compose up
```

Local configuration:
- Host: `localhost` (or `redis` in Docker network)
- Port: `6379`
- Password: (none)
- SSL: disabled

---

## Using Redis in Your Application

### Spring Boot

Enable the redis profile:
```yaml
spring:
  profiles:
    active: redis
```

Use caching annotations:
```java
@Service
public class ProductService {

    @Cacheable(value = "products", key = "#id")
    public Product getProduct(Long id) {
        return productRepository.findById(id).orElse(null);
    }

    @CacheEvict(value = "products", key = "#product.id")
    public Product updateProduct(Product product) {
        return productRepository.save(product);
    }
}
```

### Django

Use Django's cache framework:
```python
from django.core.cache import cache

cache.set('my_key', 'my_value', timeout=3600)
value = cache.get('my_key')
cache.delete('my_key')
```

---

## Comparison: MemoryDB vs Redis Cloud

| Feature | extension-memorydb | extension-redis |
|---------|-------------------|-----------------|
| Provider | AWS MemoryDB | Redis Cloud |
| Management | Terraform | Redis Cloud API |
| VPC Integration | Yes (private endpoint) | No (public endpoint) |
| Multi-cloud | No (AWS only) | Yes |
| Redis Modules | No | Yes (JSON, Search) |
| Pricing | Per-node hourly | Per-GB monthly |
| Best for | AWS-native, VPC-private | Serverless, multi-cloud |

---

## Common Issues

### "MemoryDB cluster creation taking too long"
**Problem**: MemoryDB clusters can take 10-20 minutes to create.

**Solutions**:
- This is normal - MemoryDB provisions across multiple AZs
- Check AWS console for creation status
- Ensure sufficient IAM permissions

### "Connection refused" from application
**Problem**: App can't connect to MemoryDB.

**Solutions**:
- Verify app is in the same VPC
- Check security group allows traffic from app servers
- Ensure SSL is enabled (`REDIS_SSL_ENABLED=true`)

### "Authentication failed"
**Problem**: Wrong password or user.

**Solutions**:
- Check Secrets Manager has correct credentials
- Verify `init.sh` fetches and sets env vars
- Check username matches ACL user

### "Connection timeout" (local development)
**Problem**: Local Redis not running.

**Solutions**:
- Start Redis: `docker-compose up redis`
- Check port 6379 is not in use
- Verify Docker is running

---

## Best Practices

1. **Node Sizing**:
   - Start with `db.t4g.small` for development
   - Monitor memory usage before upsizing
   - Use CloudWatch metrics for capacity planning

2. **High Availability**:
   - Enable for production workloads
   - Test failover scenarios
   - Configure appropriate connection timeouts

3. **Security**:
   - Always use TLS (enabled by default)
   - Use IAM for Secrets Manager access
   - Rotate passwords periodically

4. **Performance**:
   - Monitor eviction metrics
   - Use appropriate TTL values
   - Consider connection pooling

---

## Cost Optimization

**Tips to reduce costs**:
1. Use `db.t4g.small` for non-production environments
2. Disable HA for dev/staging
3. Consider Reserved Nodes for predictable workloads
4. Monitor memory to right-size nodes

**Cost breakdown**:
- Node hours (primary cost)
- Data transfer (minimal for VPC-internal)
- Snapshot storage (7 days included)

---

## Additional Resources

- **AWS MemoryDB Docs**: https://docs.aws.amazon.com/memorydb/
- **MemoryDB Pricing**: https://aws.amazon.com/memorydb/pricing/
- **Spring Data Redis**: https://spring.io/projects/spring-data-redis
- **django-redis**: https://github.com/jazzband/django-redis
- **Redis Commands**: https://redis.io/commands/
