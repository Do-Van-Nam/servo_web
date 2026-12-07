import { locale as rootLocale } from 'next/root-params';
import { hasLocale } from 'next-intl';
import { getRequestConfig } from 'next-intl/server';
import type viMessages from '../../messages/vi.json';
import { routing } from './routing';

type Messages = typeof viMessages;

export default getRequestConfig(async ({ locale: explicit }) => {
  // Explicit `getTranslations({ locale })` wins; otherwise read the `[locale]` root param.
  const requested = explicit ?? (await rootLocale());
  const locale = hasLocale(routing.locales, requested) ? requested : routing.defaultLocale;
  const messages = (await import(`../../messages/${locale}.json`)) as { default: Messages };
  return {
    locale,
    messages: messages.default,
    timeZone: 'Asia/Ho_Chi_Minh',
    now: new Date(),
  };
});
