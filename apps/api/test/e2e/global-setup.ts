import { execFileSync } from 'node:child_process';
import { join } from 'node:path';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { RedisContainer, type StartedRedisContainer } from '@testcontainers/redis';
import { getContainerRuntimeClient } from 'testcontainers';
import { type TestProject } from 'vitest/node';
import { type E2eInfra } from './context';

const API_ROOT = join(__dirname, '..', '..');

/** True when a Docker-compatible runtime answers; false only when none is installed / running. */
async function hasContainerRuntime(): Promise<boolean> {
  try {
    await getContainerRuntimeClient();
    return true;
  } catch {
    return false;
  }
}

function migrate(databaseUrl: string): void {
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    cwd: API_ROOT,
    env: { ...process.env, DATABASE_URL: databaseUrl },
    stdio: 'inherit',
    shell: process.platform === 'win32',
  });
}

/**
 * Order of preference: E2E_DATABASE_URL + E2E_REDIS_URL (CI service containers) →
 * Testcontainers (local Docker) → skip with an explicit message (no runtime at all).
 */
export default async function setup(project: TestProject): Promise<() => Promise<void>> {
  const containers: (StartedPostgreSqlContainer | StartedRedisContainer)[] = [];
  let infra: E2eInfra;

  const envDb = process.env.E2E_DATABASE_URL;
  const envRedis = process.env.E2E_REDIS_URL;
  if (envDb && envRedis) {
    infra = { available: true, databaseUrl: envDb, redisUrl: envRedis };
  } else if (await hasContainerRuntime()) {
    const [pg, redis] = await Promise.all([
      new PostgreSqlContainer('postgres:18-alpine').withDatabase('servo_e2e').start(),
      new RedisContainer('redis:8-alpine').start(),
    ]);
    containers.push(pg, redis);
    infra = {
      available: true,
      databaseUrl: pg.getConnectionUri(),
      redisUrl: redis.getConnectionUrl(),
    };
  } else {
    infra = {
      available: false,
      reason:
        'API e2e skipped: no Docker runtime and no E2E_DATABASE_URL/E2E_REDIS_URL. ' +
        'Start Docker Desktop (Testcontainers) or export both URLs to run them.',
    };
    process.stdout.write(`\n⚠  ${infra.reason}\n\n`);
  }

  if (infra.available) migrate(infra.databaseUrl);
  project.provide('e2e', infra);

  return async () => {
    await Promise.allSettled(containers.map((c) => c.stop()));
  };
}
