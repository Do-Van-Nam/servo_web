import { resolve } from 'node:path';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

/**
 * API e2e: real Postgres + Redis (Testcontainers locally, CI service containers via
 * E2E_DATABASE_URL / E2E_REDIS_URL), real migrations, supertest against the Nest app.
 */
export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  resolve: { alias: { '@': resolve(process.cwd(), 'src') } },
  test: {
    include: ['test/e2e/**/*.e2e-spec.ts'],
    environment: 'node',
    globalSetup: ['test/e2e/global-setup.ts'],
    setupFiles: ['test/e2e/setup-env.ts'],
    fileParallelism: false,
    testTimeout: 30_000,
    hookTimeout: 180_000,
  },
});
