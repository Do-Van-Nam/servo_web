import { defineConfig } from 'prisma/config';
import { loadRootEnv } from './src/core/config/load-env';

loadRootEnv(process.cwd());

// Migrations need a direct connection: Neon's pooled host (PgBouncer, transaction mode) does not
// support the session-level advisory lock Prisma Migrate takes. Falls back to DATABASE_URL.
const url = process.env.DIRECT_URL?.trim() || process.env.DATABASE_URL;

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
    seed: 'ts-node --transpile-only -r tsconfig-paths/register prisma/seed.ts',
  },
  // `prisma generate` does not need a database; migrate / seed do.
  ...(url ? { datasource: { url } } : {}),
});
