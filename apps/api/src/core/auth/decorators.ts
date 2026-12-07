import { createParamDecorator, type ExecutionContext, SetMetadata } from '@nestjs/common';
import { ErrorCode, type Role } from '@servo/contracts';
import { AppError } from '@/core/errors/app-error';
import { type AuthenticatedRequest, type AuthUser } from './auth.types';

export const IS_PUBLIC = 'servo:isPublic';
export const ROLES = 'servo:roles';

/** Route reachable without authentication (a valid token is still attached if present). */
export const Public = () => SetMetadata(IS_PUBLIC, true);

/** Restricts a route to the given roles (authentication is implied). */
export const Roles = (...roles: readonly Role[]) => SetMetadata(ROLES, roles);

/** Injects the authenticated user; throws UNAUTHENTICATED on public routes without a user. */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): AuthUser => {
  const user = ctx.switchToHttp().getRequest<AuthenticatedRequest>().user;
  if (!user) throw new AppError(ErrorCode.UNAUTHENTICATED, 'Authentication required');
  return user;
});
