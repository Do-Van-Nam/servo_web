import { type Role } from '@servo/contracts';
import { type UserAccount } from '../domain/user';

export interface AccessTokenIssuer {
  sign(identity: {
    id: string;
    role: Role;
    sessionId: string;
  }): Promise<{ token: string; expiresAt: Date }>;
}

export interface AuthMailer {
  sendEmailVerification(user: UserAccount, token: string): Promise<void>;
  sendPasswordReset(user: UserAccount, token: string): Promise<void>;
}

export interface AuthSettings {
  refreshTokenTtlDays: number;
}

/** Request metadata stored on the session (shown in "active sessions"). */
export interface ClientInfo {
  userAgent: string | null;
  ip: string | null;
}

/** Tokens and session produced by a successful sign-in / refresh. */
export interface IssuedSession {
  user: UserAccount;
  sessionId: string;
  accessToken: string;
  accessTokenExpiresAt: Date;
  refreshToken: string;
  refreshTokenExpiresAt: Date;
}

export const ACCESS_TOKEN_ISSUER = Symbol('AccessTokenIssuer');
export const AUTH_MAILER = Symbol('AuthMailer');
export const AUTH_SETTINGS = Symbol('AuthSettings');
