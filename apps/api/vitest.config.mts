import { resolve } from 'node:path';
import swc from 'unplugin-swc';
import { defineConfig } from 'vitest/config';

// Unit tests (src, *.spec.ts). SWC keeps decorator metadata for Nest DI (D6).
export default defineConfig({
  plugins: [swc.vite({ module: { type: 'es6' } })],
  resolve: { alias: { '@': resolve(process.cwd(), 'src') } },
  test: {
    include: ['src/**/*.spec.ts'],
    environment: 'node',
    globals: false,
    passWithNoTests: false,
  },
});
