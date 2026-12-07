import { type Locale, type Role } from '@servo/contracts';
import { type LoginSession, type StoredRefreshToken } from './session';
import { type UserAccount } from './user';
import { type StoredVerificationToken, type VerificationPurpose } from './verification';

export interface NewUser {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  passwordHash: string;
  role: Role;
  locale: Locale;
}

export interface UserProfilePatch {
  name?: string;
  phone?: string | null;
  locale?: Locale;
  passwordHash?: string;
  emailVerifiedAt?: Date;
}

export interface UserRepository {
  findById(id: string): Promise<UserAccount | null>;
  /** Includes soft-deleted accounts (email stays unique). */
  findByEmail(email: string): Promise<UserAccount | null>;
  /** Active accounts of a role that have a PIN. */
  findWithPinByRole(role: Role): Promise<UserAccount[]>;
  create(user: NewUser): Promise<UserAccount>;
  update(id: string, patch: UserProfilePatch): Promise<UserAccount>;
}

export interface NewSession {
  id: string;
  userId: string;
  userAgent: string | null;
  ip: string | null;
  expiresAt: Date;
}

export interface SessionRepository {
  create(session: NewSession): Promise<LoginSession>;
  findById(id: string): Promise<LoginSession | null>;
  listActive(userId: string, now: Date): Promise<LoginSession[]>;
  touch(id: string, at: Date): Promise<void>;
  revoke(id: string, at: Date): Promise<void>;
  revokeAllForUser(userId: string, at: Date, exceptSessionId?: string): Promise<void>;

  addRefreshToken(token: {
    id: string;
    sessionId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
  findRefreshToken(tokenHash: string): Promise<StoredRefreshToken | null>;
  /** Atomically marks the token used; false when it was already used (lost race = replay). */
  markRefreshTokenUsed(id: string, at: Date): Promise<boolean>;
}

export interface VerificationTokenRepository {
  create(token: {
    id: string;
    userId: string;
    purpose: VerificationPurpose;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
  findByHash(tokenHash: string): Promise<StoredVerificationToken | null>;
  markUsed(id: string, at: Date): Promise<boolean>;
  /** Invalidates outstanding links of a purpose (e.g. older reset links). */
  invalidateAll(userId: string, purpose: VerificationPurpose, at: Date): Promise<void>;
}

export const USER_REPOSITORY = Symbol('UserRepository');
export const SESSION_REPOSITORY = Symbol('SessionRepository');
export const VERIFICATION_TOKEN_REPOSITORY = Symbol('VerificationTokenRepository');
