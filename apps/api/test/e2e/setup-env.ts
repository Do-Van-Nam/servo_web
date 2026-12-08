import { inject } from 'vitest';
import './context';

// Runs in every e2e worker before test files import the app: point it at the test infra.
const infra = inject('e2e');
if (infra.available) {
  process.env.DATABASE_URL = infra.databaseUrl;
  process.env.REDIS_URL = infra.redisUrl;
}
process.env.NODE_ENV = 'test';
process.env.LOG_LEVEL = 'silent';
process.env.THROTTLE_ENABLED = 'false';
// Workers on: mails / notifications go through BullMQ like in production.
process.env.RUN_WORKERS = 'true';
process.env.SWAGGER_ENABLED = 'false';
process.env.SENTRY_DSN = '';
process.env.COOKIE_SECURE = 'false';
process.env.JWT_ACCESS_SECRET ??= 'e2e-access-secret-0123456789abcdef0123456789';
process.env.CSRF_SECRET ??= 'e2e-csrf-secret-0123456789abcdef0123456789ab';
process.env.CORS_ORIGINS = 'http://localhost:3000';
process.env.SMTP_HOST = '127.0.0.1';
process.env.SMTP_PORT = '1';
