import * as Sentry from '@sentry/nextjs';

/** Server/edge Sentry init. A no-op unless `SENTRY_DSN` / `NEXT_PUBLIC_SENTRY_DSN` is set. */
export function register(): void {
  const dsn = process.env.SENTRY_DSN ?? process.env.NEXT_PUBLIC_SENTRY_DSN;
  if (!dsn) return;
  Sentry.init({
    dsn,
    environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
    tracesSampleRate: process.env.NODE_ENV === 'production' ? 0.1 : 1,
  });
}

export const onRequestError = Sentry.captureRequestError;
