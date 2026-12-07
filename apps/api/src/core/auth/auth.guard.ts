import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { AUTH_COOKIES, ErrorCode } from '@servo/contracts';
import { AppError } from '@/core/errors/app-error';
import { AccessTokenService } from './access-token.service';
import { type AuthenticatedRequest, type AuthTransport } from './auth.types';
import { IS_PUBLIC } from './decorators';

export function readAccessToken(
  req: AuthenticatedRequest,
): { token: string; transport: AuthTransport } | null {
  const header = req.headers.authorization;
  if (typeof header === 'string' && header.startsWith('Bearer ')) {
    const token = header.slice('Bearer '.length).trim();
    if (token) return { token, transport: 'bearer' };
  }
  const cookies = req.cookies as Record<string, string | undefined> | undefined;
  const cookie = cookies?.[AUTH_COOKIES.access];
  return cookie ? { token: cookie, transport: 'cookie' } : null;
}

/** Global guard: cookie `sv_at` or `Authorization: Bearer` (D20, D22). */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    private readonly reflector: Reflector,
    private readonly tokens: AccessTokenService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    if (context.getType() !== 'http') return true;
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const isPublic = this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC, [
      context.getHandler(),
      context.getClass(),
    ]);

    const found = readAccessToken(req);
    const user = found ? await this.tokens.verify(found.token) : null;
    if (user && found) {
      req.user = user;
      req.authTransport = found.transport;
    }
    if (isPublic || user) return true;
    throw new AppError(ErrorCode.UNAUTHENTICATED, 'Authentication required');
  }
}
