import { ErrorCode } from '@servo/contracts';
import { DomainError } from '@/core/errors/app-error';

export const invalidCredentials = () =>
  new DomainError(ErrorCode.INVALID_CREDENTIALS, 'Invalid email or password');
export const emailTaken = () => new DomainError(ErrorCode.EMAIL_TAKEN, 'Email already registered');
export const sessionExpired = () =>
  new DomainError(ErrorCode.UNAUTHENTICATED, 'Session expired, please sign in again');
export const refreshReused = () =>
  new DomainError(ErrorCode.REFRESH_TOKEN_REUSED, 'Refresh token reuse detected; session revoked');
export const tokenInvalid = () => new DomainError(ErrorCode.TOKEN_INVALID, 'Invalid or used link');
export const tokenExpired = () => new DomainError(ErrorCode.TOKEN_EXPIRED, 'Link has expired');
export const sessionNotFound = () => new DomainError(ErrorCode.NOT_FOUND, 'Session not found');
