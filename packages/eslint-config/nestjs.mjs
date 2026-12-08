import baseConfig from './base.mjs';

export default [
  ...baseConfig,
  {
    files: ['src/**/*.ts', 'test/**/*.ts'],
    rules: {
      'no-console': 'error',
      '@typescript-eslint/consistent-type-imports': 'off',
    },
  },
  {
    files: ['prisma/seed.ts'],
    rules: {
      'no-console': ['error', { allow: ['info', 'warn', 'error'] }],
    },
  },
  // Enforce DDD & Clean Architecture dependency boundaries
  {
    files: ['src/common/domain/**/*.ts', 'src/modules/*/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@nestjs/*', '@prisma/*', '**/prisma/*', '**/generated/prisma*'],
              message: 'Domain layer must not depend on NestJS or Prisma.',
            },
            {
              group: ['**/infrastructure/**', '**/presentation/**', '**/application/**'],
              message:
                'Domain layer is innermost and cannot import application, infrastructure, or presentation.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/common/application/**/*.ts', 'src/modules/*/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@prisma/*', '**/prisma/*', '**/generated/prisma*'],
              message: 'Application layer must not depend directly on Prisma.',
            },
            {
              group: ['**/infrastructure/**', '**/presentation/**'],
              message: 'Application layer cannot import infrastructure or presentation.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/common/presentation/**/*.ts', 'src/modules/*/presentation/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@prisma/*', '**/prisma/*', '**/generated/prisma*'],
              message: 'Presentation layer must not query or depend on Prisma directly.',
            },
            {
              group: ['**/infrastructure/**'],
              message:
                'Presentation layer must not import infrastructure implementations directly.',
            },
          ],
        },
      ],
    },
  },
];
