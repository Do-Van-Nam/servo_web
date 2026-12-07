import { type CookieOptions } from 'express';
import { type AppConfig } from '@/core/config/app-config';

/** Common attributes of every cookie the API sets (D20–D25). */
export function baseCookieOptions(config: AppConfig): CookieOptions {
  return {
    sameSite: 'lax',
    secure: config.env.COOKIE_SECURE,
    ...(config.env.COOKIE_DOMAIN ? { domain: config.env.COOKIE_DOMAIN } : {}),
  };
}
