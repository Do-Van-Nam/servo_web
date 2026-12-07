import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { AUTH_COOKIES, CSRF_HEADER, ErrorCode } from '@servo/contracts';
import { type Request } from 'express';
import { AppError } from '@/core/errors/app-error';
import { CsrfService } from './csrf.service';

const SAFE_METHODS = new Set(['GET', 'HEAD', 'OPTIONS']);

/**
 * Global guard: unsafe requests that carry session cookies (and no `Authorization` header,
 * which browsers cannot add cross-site) must echo the `sv_csrf` cookie in `x-csrf-token`.
 */
@Injectable()
export class CsrfGuard implements CanActivate {
  constructor(private readonly csrf: CsrfService) {}

  canActivate(context: ExecutionContext): boolean {
    if (context.getType() !== 'http') return true;
    const req = context.switchToHttp().getRequest<Request>();
    if (SAFE_METHODS.has(req.method)) return true;
    if (req.headers.authorization) return true;
    const cookies = (req.cookies as Record<string, string | undefined> | undefined) ?? {};
    const hasSessionCookie = Boolean(cookies[AUTH_COOKIES.access] ?? cookies[AUTH_COOKIES.refresh]);
    if (!hasSessionCookie) return true;
    const header = req.headers[CSRF_HEADER];
    if (
      this.csrf.verify(typeof header === 'string' ? header : undefined, cookies[AUTH_COOKIES.csrf])
    ) {
      return true;
    }
    throw new AppError(ErrorCode.CSRF_INVALID, 'Missing or invalid CSRF token');
  }
}
