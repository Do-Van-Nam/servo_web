import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { NestFactory } from '@nestjs/core';
import { type NestExpressApplication } from '@nestjs/platform-express';
import { loadRootEnv } from '../src/core/config/load-env';

/**
 * Writes apps/api/openapi.json (input of `@servo/api-client` / orval). Needs no running
 * database or Redis: the app is created but never initialised or listened.
 */
const PLACEHOLDERS: Record<string, string> = {
  DATABASE_URL: 'postgresql://servo:servo@localhost:5432/servo',
  JWT_ACCESS_SECRET: 'openapi-export-placeholder-secret-0000000000',
  CSRF_SECRET: 'openapi-export-placeholder-secret-0000000000',
};

async function main(): Promise<void> {
  loadRootEnv(__dirname);
  for (const [key, value] of Object.entries(PLACEHOLDERS)) process.env[key] ??= value;
  process.env.RUN_WORKERS = 'false';
  process.env.SENTRY_DSN = '';

  const { AppModule } = await import('../src/app.module');
  const { configureApp } = await import('../src/bootstrap');
  const { buildOpenApiDocument } = await import('../src/openapi');

  const app = await NestFactory.create<NestExpressApplication>(AppModule, {
    logger: ['error'],
    bodyParser: false,
    abortOnError: false,
  });
  configureApp(app);
  const document = buildOpenApiDocument(app);
  const target = join(__dirname, '..', 'openapi.json');
  writeFileSync(target, `${JSON.stringify(document, null, 2)}\n`, 'utf8');
  process.stdout.write(`OpenAPI written to ${target}\n`);
  await app.close().catch(() => undefined);
  process.exit(0);
}

main().catch((error: unknown) => {
  process.stderr.write(
    `${error instanceof Error ? (error.stack ?? error.message) : String(error)}\n`,
  );
  process.exit(1);
});
