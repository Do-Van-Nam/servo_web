import * as Sentry from '@sentry/nextjs';
import { isApiError } from '@servo/api-client/errors';

/**
 * Reports an unexpected error to Sentry (no-op when Sentry is not configured).
 * Expected API failures (4xx Problem Details) are not reported — they are user feedback.
 */
export function reportError(error: unknown, context?: Record<string, unknown>): void {
  if (isApiError(error) && error.status > 0 && error.status < 500) return;
  Sentry.captureException(error, context ? { extra: context } : undefined);
}
