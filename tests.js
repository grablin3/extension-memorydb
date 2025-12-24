/**
 * Genesis3 Module Test Configuration - AWS MemoryDB Extension
 */

module.exports = {
  moduleId: 'extension-memorydb',
  moduleName: 'AWS MemoryDB Cache',

  scenarios: [
    {
      name: 'memorydb-basic',
      description: 'Basic MemoryDB setup with default node type',
      config: {
        moduleId: 'cache-memorydb',
        kind: 'extension',
        type: 'cache',
        layers: ['backend', 'ops'],
        enabled: true,
        fieldValues: {
          memorydbNodeType: 'db.t4g.small',
          memorydbHighAvailability: false
        }
      },
      boundBackendModule: {
        moduleId: 'backend-spring',
        provider: 'spring'
      },
      expectedFiles: [
        'backend-spring/src/main/resources/application-redis.yaml',
        'backend-spring/src/main/java/com/example/config/RedisConfig.java'
      ],
      expectedContent: {
        'backend-spring/src/main/resources/application-redis.yaml': [
          'spring:',
          'data:',
          'redis:',
          'host: ${REDIS_HOST:localhost}'
        ]
      }
    },
    {
      name: 'memorydb-high-availability',
      description: 'MemoryDB with high availability enabled',
      config: {
        moduleId: 'cache-memorydb-ha',
        kind: 'extension',
        type: 'cache',
        layers: ['backend', 'ops'],
        enabled: true,
        fieldValues: {
          memorydbNodeType: 'db.r6g.large',
          memorydbHighAvailability: true
        }
      },
      boundBackendModule: {
        moduleId: 'backend-spring',
        provider: 'spring'
      },
      expectedFragments: {
        'terraform-memorydb': {
          contains: [
            'aws_memorydb_cluster',
            'num_replicas_per_shard = var.memorydb_high_availability ? 1 : 0'
          ]
        },
        'terraform-memorydb-variables': {
          contains: [
            'variable "memorydb_node_type"',
            'variable "memorydb_high_availability"'
          ]
        }
      }
    },
    {
      name: 'memorydb-django',
      description: 'MemoryDB with Django backend',
      config: {
        moduleId: 'cache-memorydb',
        kind: 'extension',
        type: 'cache',
        layers: ['backend', 'ops'],
        enabled: true,
        fieldValues: {
          memorydbNodeType: 'db.t4g.medium',
          memorydbHighAvailability: false
        }
      },
      boundBackendModule: {
        moduleId: 'backend-drf',
        provider: 'drf'
      },
      expectedFiles: [
        'backend-drf/prj_testproject/settings/redis.py'
      ],
      expectedContent: {
        'backend-drf/prj_testproject/settings/redis.py': [
          'django_redis.cache.RedisCache',
          'CACHES',
          'REDIS_HOST'
        ]
      }
    },
    {
      name: 'memorydb-terraform-fragments',
      description: 'MemoryDB Terraform fragment generation',
      config: {
        moduleId: 'cache-memorydb',
        kind: 'extension',
        type: 'cache',
        layers: ['backend', 'ops'],
        enabled: true,
        fieldValues: {
          memorydbNodeType: 'db.t4g.small',
          memorydbHighAvailability: false
        }
      },
      providesFragments: {
        'cache-provider': {
          mode: 'conflict'
        },
        'terraform-memorydb': {
          mode: 'append'
        },
        'terraform-memorydb-variables': {
          mode: 'append'
        },
        'terraform-memorydb-outputs': {
          mode: 'append'
        },
        'docker-compose-redis': {
          mode: 'append'
        }
      }
    },
    {
      name: 'memorydb-secrets-manager',
      description: 'MemoryDB credentials stored in Secrets Manager',
      config: {
        moduleId: 'cache-memorydb',
        kind: 'extension',
        type: 'cache',
        layers: ['backend', 'ops'],
        enabled: true,
        fieldValues: {
          memorydbNodeType: 'db.t4g.small',
          memorydbHighAvailability: false
        }
      },
      expectedFragments: {
        'terraform-memorydb': {
          contains: [
            'aws_secretsmanager_secret',
            'aws_secretsmanager_secret_version',
            'REDIS_URL',
            'REDIS_HOST',
            'REDIS_PORT',
            'REDIS_PASSWORD'
          ]
        }
      }
    }
  ]
};
