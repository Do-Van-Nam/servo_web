import globals from 'globals';
import { base } from './base.js';

/**
 * NestJS + Clean Architecture layering:
 * domain      → pure TS, no framework/infrastructure imports
 * application → domain + ports only (no Prisma, no HTTP)
 * presentation→ calls use cases only (no Prisma / infrastructure)
 */
export const nest = [
  ...base,
  { languageOptions: { globals: { ...globals.node } } },
  {
    rules: {
      '@typescript-eslint/no-extraneous-class': 'off',
      '@typescript-eslint/no-unsafe-declaration-merging': 'off',
      // Nest option types are declared as classes but meant to be passed as plain objects.
      '@typescript-eslint/no-unsafe-class-instance-assignment': 'off',
    },
  },
  {
    files: ['src/modules/*/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@nestjs/*', '@prisma/*', '**/generated/**', 'express', 'ioredis', 'bullmq'],
              message: 'Domain layer must stay framework-free.',
            },
            {
              group: ['**/application/**', '**/infrastructure/**', '**/presentation/**'],
              message: 'Domain must not depend on outer layers.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/modules/*/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@prisma/*', '**/generated/**', 'express', 'ioredis'],
              message: 'Application layer depends on ports, not infrastructure.',
            },
            {
              group: ['**/infrastructure/**', '**/presentation/**'],
              message: 'Application must not depend on infrastructure/presentation.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/modules/*/presentation/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['@prisma/*', '**/generated/**', '**/infrastructure/**'],
              message: 'Controllers only call use cases.',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['**/*.spec.ts', '**/*.e2e-spec.ts', 'test/**/*.ts'],
    rules: {
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-non-null-assertion': 'off',
      '@typescript-eslint/unbound-method': 'off',
    },
  },
];

export default nest;
