import { defineConfig } from 'prisma/config';
import { loadRootEnv } from './src/core/config/load-env';

loadRootEnv(process.cwd());

const url = process.env.DATABASE_URL;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'ts-node --transpile-only -r tsconfig-paths/register prisma/seed.ts',
  },
  // `prisma generate` does not need a database; migrate / seed do.
  ...(url ? { datasource: { url } } : {}),
});
