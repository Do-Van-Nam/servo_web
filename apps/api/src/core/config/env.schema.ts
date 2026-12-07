import { z } from 'zod';

const bool = z.enum(['true', 'false', '1', '0', '']).transform((v) => v === 'true' || v === '1');
const boolDefault = (value: boolean) => bool.default(value);
const optionalString = z
  .string()
  .trim()
  .transform((v) => (v === '' ? undefined : v))
  .optional();

const PLACEHOLDER_SECRET = /change-me/i;

export const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    API_PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    API_PUBLIC_URL: z.url().default('http://localhost:4000'),
    WEB_PUBLIC_URL: z.url().default('http://localhost:3000'),
    CORS_ORIGINS: z
      .string()
      .default('http://localhost:3000')
      .transform((v) =>
        v
          .split(',')
          .map((o) => o.trim())
          .filter(Boolean),
      )
      .pipe(z.array(z.url())),
    COOKIE_DOMAIN: optionalString,
    COOKIE_SECURE: boolDefault(false),
    TRUST_PROXY: boolDefault(false),
    /** Global rate limiting (disable only in automated tests). */
    THROTTLE_ENABLED: boolDefault(true),
    /** Requests per minute per IP for ordinary routes (auth routes have stricter limits). */
    THROTTLE_LIMIT: z.coerce.number().int().min(1).default(300),

    DATABASE_URL: z.string().min(1).startsWith('postgres'),
    REDIS_URL: z.string().min(1).startsWith('redis').default('redis://localhost:6379'),
    /** Run BullMQ processors inside the API process (set to false when using `dist/worker.js`). */
    RUN_WORKERS: boolDefault(true),

    JWT_ACCESS_SECRET: z.string().min(32),
    JWT_ACCESS_TTL_SECONDS: z.coerce.number().int().min(60).max(86_400).default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(365).default(30),
    CSRF_SECRET: z.string().min(32),

    MAIL_FROM: z.string().min(3).default('Servo <no-reply@servo.local>'),
    SMTP_HOST: z.string().min(1).default('localhost'),
    SMTP_PORT: z.coerce.number().int().default(1025),
    SMTP_USER: optionalString,
    SMTP_PASSWORD: optionalString,
    SMTP_SECURE: boolDefault(false),

    S3_ENDPOINT: optionalString.pipe(z.url().optional()),
    S3_PUBLIC_URL: z.url().default('http://localhost:9000/servo-uploads'),
    S3_REGION: z.string().default('us-east-1'),
    S3_BUCKET: z.string().min(1).default('servo-uploads'),
    S3_ACCESS_KEY: optionalString,
    S3_SECRET_KEY: optionalString,
    S3_FORCE_PATH_STYLE: boolDefault(true),

    WEB_PUSH_ENABLED: boolDefault(false),
    VAPID_PUBLIC_KEY: optionalString,
    VAPID_PRIVATE_KEY: optionalString,
    VAPID_SUBJECT: z.string().default('mailto:admin@servo.local'),

    SWAGGER_ENABLED: boolDefault(false),
    SWAGGER_USER: optionalString,
    SWAGGER_PASSWORD: optionalString,

    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    SENTRY_DSN: optionalString.pipe(z.url().optional()),
    SENTRY_ENVIRONMENT: optionalString,
  })
  .superRefine((env, ctx) => {
    if (env.WEB_PUSH_ENABLED && (!env.VAPID_PUBLIC_KEY || !env.VAPID_PRIVATE_KEY)) {
      ctx.addIssue({
        code: 'custom',
        path: ['VAPID_PUBLIC_KEY'],
        message: 'VAPID_PUBLIC_KEY and VAPID_PRIVATE_KEY are required when WEB_PUSH_ENABLED=true',
      });
    }
    if (env.SWAGGER_USER && !env.SWAGGER_PASSWORD) {
      ctx.addIssue({
        code: 'custom',
        path: ['SWAGGER_PASSWORD'],
        message: 'SWAGGER_PASSWORD is required when SWAGGER_USER is set',
      });
    }
    if (env.NODE_ENV === 'production') {
      for (const key of ['JWT_ACCESS_SECRET', 'CSRF_SECRET'] as const) {
        if (PLACEHOLDER_SECRET.test(env[key])) {
          ctx.addIssue({
            code: 'custom',
            path: [key],
            message: 'placeholder secret in production',
          });
        }
      }
      if (!env.COOKIE_SECURE) {
        ctx.addIssue({
          code: 'custom',
          path: ['COOKIE_SECURE'],
          message: 'must be true in production',
        });
      }
    }
  });

export type Env = z.infer<typeof EnvSchema>;

export class EnvValidationError extends Error {
  constructor(readonly issues: readonly string[]) {
    super(`Invalid environment configuration:\n${issues.map((i) => `  - ${i}`).join('\n')}`);
    this.name = 'EnvValidationError';
  }
}

/** Parses `source` (defaults to `process.env`) and throws a readable error listing every problem. */
export function parseEnv(source: Record<string, string | undefined> = process.env): Env {
  const result = EnvSchema.safeParse(source);
  if (!result.success) {
    throw new EnvValidationError(
      result.error.issues.map((issue) => `${issue.path.join('.') || '(root)'}: ${issue.message}`),
    );
  }
  return result.data;
}
