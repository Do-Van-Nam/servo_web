import { createEnv } from '@t3-oss/env-nextjs';
import { z } from 'zod';

/**
 * Typed, validated environment (server + public). Import `env` instead of reading
 * `process.env`. Set `SKIP_ENV_VALIDATION=1` for Docker builds where values arrive at runtime.
 */
const DEFAULT_SITE_URL = 'http://localhost:3000';
const DEFAULT_API_URL = 'http://localhost:4000/api/v1';

// Defaults are repeated in `runtimeEnv` because `skipValidation` bypasses zod (and its defaults).
const orDefault = (value: string | undefined, fallback: string): string =>
  value ? value : fallback;

export const env = createEnv({
  server: {
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    /** API base used by Server Components / proxy (inside Docker: http://api:4000/api/v1). */
    API_INTERNAL_URL: z.url().default(DEFAULT_API_URL),
  },
  client: {
    NEXT_PUBLIC_SITE_URL: z.url().default(DEFAULT_SITE_URL),
    NEXT_PUBLIC_API_URL: z.url().default(DEFAULT_API_URL),
    NEXT_PUBLIC_SENTRY_DSN: z
      .string()
      .optional()
      .transform((v) => (v ? v : undefined))
      .pipe(z.url().optional()),
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: z
      .string()
      .optional()
      .transform((v) => (v ? v : undefined)),
  },
  runtimeEnv: {
    NODE_ENV: process.env.NODE_ENV,
    API_INTERNAL_URL: orDefault(process.env.API_INTERNAL_URL, DEFAULT_API_URL),
    NEXT_PUBLIC_SITE_URL: orDefault(process.env.NEXT_PUBLIC_SITE_URL, DEFAULT_SITE_URL),
    NEXT_PUBLIC_API_URL: orDefault(process.env.NEXT_PUBLIC_API_URL, DEFAULT_API_URL),
    NEXT_PUBLIC_SENTRY_DSN: process.env.NEXT_PUBLIC_SENTRY_DSN,
    NEXT_PUBLIC_VAPID_PUBLIC_KEY: process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY,
  },
  skipValidation: Boolean(process.env.SKIP_ENV_VALIDATION),
  emptyStringAsUndefined: true,
});
