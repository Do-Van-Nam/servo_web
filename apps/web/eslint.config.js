import { next } from '@servo/eslint-config/next';

export default [
  {
    ignores: ['.next/**', 'next-env.d.ts', 'playwright-report/**', 'test-results/**', 'public/**'],
  },
  ...next,
  {
    // Config / test tooling files live outside src and are not part of the boundaries graph.
    files: ['*.config.{ts,mjs}', 'e2e/**/*.ts'],
    rules: { 'boundaries/dependencies': 'off' },
  },
  {
    // The shared `next` preset re-enables this type-aware rule after base disables type info for JS.
    files: ['**/*.{js,mjs,cjs}'],
    rules: { '@typescript-eslint/no-misused-promises': 'off' },
  },
];
