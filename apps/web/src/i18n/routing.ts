import { defineRouting } from 'next-intl/routing';

/**
 * Locales (D40): Vietnamese is the default and has no prefix (`/menu`), English lives under `/en`.
 */
export const routing = defineRouting({
  locales: ['vi', 'en'],
  defaultLocale: 'vi',
  localePrefix: 'as-needed',
  localeCookie: { name: 'NEXT_LOCALE', maxAge: 60 * 60 * 24 * 365 },
});

export type AppLocale = (typeof routing.locales)[number];
