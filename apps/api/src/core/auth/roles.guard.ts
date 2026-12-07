import { type CanActivate, type ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ErrorCode, type Role } from '@servo/contracts';
import { AppError } from '@/core/errors/app-error';
import { type AuthenticatedRequest } from './auth.types';
import { ROLES } from './decorators';

/** Global guard enforcing `@Roles(...)`. Runs after `AuthGuard`. */
@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<readonly Role[] | undefined>(ROLES, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;
    const user = context.switchToHttp().getRequest<AuthenticatedRequest>().user;
    if (!user) throw new AppError(ErrorCode.UNAUTHENTICATED, 'Authentication required');
    if (!roles.includes(user.role)) throw new AppError(ErrorCode.FORBIDDEN, 'Insufficient role');
    return true;
  }
}
