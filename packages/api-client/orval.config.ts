import { defineConfig } from 'orval';

/**
 * `pnpm gen:api` (root) exports apps/api/openapi.json then runs this config.
 * Output: one folder per OpenAPI tag under src/gen/endpoints, models under src/gen/model,
 * TanStack Query hooks calling `customFetch` (cookies + CSRF + refresh + Problem Details).
 */
export default defineConfig({
  servo: {
    input: { target: '../../apps/api/openapi.json' },
    output: {
      mode: 'tags-split',
      target: './src/gen/endpoints',
      schemas: './src/gen/model',
      client: 'react-query',
      httpClient: 'fetch',
      clean: true,
      override: {
        mutator: { path: './src/fetcher.ts', name: 'customFetch' },
        fetch: { includeHttpResponseReturnType: false },
        query: { useQuery: true, useInfinite: false, useSuspenseQuery: false },
      },
    },
    hooks: { afterAllFilesWrite: 'node ./scripts/write-gen-index.mjs' },
  },
});
