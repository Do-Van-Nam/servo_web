import type messages from '../../messages/vi.json';
import type { routing } from './routing';

/** Typed next-intl: unknown message keys and wrong locales are compile errors. */
declare module 'next-intl' {
  interface AppConfig {
    Locale: (typeof routing.locales)[number];
    Messages: typeof messages;
  }
}
