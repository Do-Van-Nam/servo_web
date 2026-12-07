import { Injectable } from '@nestjs/common';
import { AUTH_COOKIES } from '@servo/contracts';
import { type Response } from 'express';
import { AppConfig } from '@/core/config/app-config';
import { baseCookieOptions } from '@/core/security/cookies';
import { CsrfService } from '@/core/security/csrf.service';
import { type IssuedSession } from '../application/ports';

/** Refresh cookie is only sent to the auth endpoints (D21). */
export const REFRESH_COOKIE_PATH = '/api/v1/auth';

@Injectable()
export class AuthCookies {
  constructor(
    private readonly config: AppConfig,
    private readonly csrf: CsrfService,
  ) {}

  /** Sets `sv_at`, `sv_rt` (httpOnly) and a fresh `sv_csrf` (readable by JS). */
  setSession(res: Response, issued: IssuedSession): void {
    const base = baseCookieOptions(this.config);
    res.cookie(AUTH_COOKIES.access, issued.accessToken, {
      ...base,
      httpOnly: true,
      path: '/',
      expires: issued.accessTokenExpiresAt,
    });
    res.cookie(AUTH_COOKIES.refresh, issued.refreshToken, {
      ...base,
      httpOnly: true,
      path: REFRESH_COOKIE_PATH,
      expires: issued.refreshTokenExpiresAt,
    });
    this.setCsrf(res, issued.refreshTokenExpiresAt);
  }

  /** Issues a CSRF token cookie and returns the token. */
  setCsrf(res: Response, expires?: Date): string {
    const token = this.csrf.issue();
    res.cookie(AUTH_COOKIES.csrf, token, {
      ...baseCookieOptions(this.config),
      httpOnly: false,
      path: '/',
      ...(expires ? { expires } : {}),
    });
    return token;
  }

  clearSession(res: Response): void {
    const base = baseCookieOptions(this.config);
    res.clearCookie(AUTH_COOKIES.access, { ...base, httpOnly: true, path: '/' });
    res.clearCookie(AUTH_COOKIES.refresh, { ...base, httpOnly: true, path: REFRESH_COOKIE_PATH });
  }
}
