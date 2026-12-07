import { defineConfig } from 'tsdown';

export default defineConfig({
  entry: ['src/index.ts'],
  format: ['esm', 'cjs'],
  // `.js`/`.d.ts` for ESM and `.cjs`/`.d.cts` for CJS, matching package.json `exports`.
  fixedExtension: false,
  dts: true,
  clean: true,
  sourcemap: true,
});
