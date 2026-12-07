'use client';

import { useTranslations } from 'next-intl';
import { useCallback } from 'react';
import { errorMessageKey } from './error-message';

/** Returns a function translating any error to a localized, user-facing message. */
export function useErrorMessage(): (error: unknown) => string {
  const t = useTranslations('errors');
  return useCallback((error: unknown) => t(errorMessageKey(error)), [t]);
}
