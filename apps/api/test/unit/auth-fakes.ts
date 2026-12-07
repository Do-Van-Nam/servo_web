import { type Role } from '@servo/contracts';
import {
  type NewSession,
  type NewUser,
  type SessionRepository,
  type UserProfilePatch,
  type UserRepository,
  type VerificationTokenRepository,
} from '@/modules/auth/domain/repositories';
import { type LoginSession, type StoredRefreshToken } from '@/modules/auth/domain/session';
import { type UserAccount } from '@/modules/auth/domain/user';
import {
  type StoredVerificationToken,
  type VerificationPurpose,
} from '@/modules/auth/domain/verification';

export class InMemoryUsers implements UserRepository {
  readonly rows = new Map<string, UserAccount>();

  add(user: Partial<UserAccount> & Pick<UserAccount, 'id' | 'email'>): UserAccount {
    const full: UserAccount = {
      name: 'Test User',
      phone: null,
      passwordHash: null,
      pinHash: null,
      role: 'CUSTOMER',
      shift: null,
      locale: 'vi',
      emailVerifiedAt: null,
      createdAt: new Date('2026-01-01T00:00:00Z'),
      deletedAt: null,
      ...user,
    };
    this.rows.set(full.id, full);
    return full;
  }

  findById(id: string): Promise<UserAccount | null> {
    return Promise.resolve(this.rows.get(id) ?? null);
  }

  findByEmail(email: string): Promise<UserAccount | null> {
    return Promise.resolve([...this.rows.values()].find((u) => u.email === email) ?? null);
  }

  findWithPinByRole(role: Role): Promise<UserAccount[]> {
    return Promise.resolve(
      [...this.rows.values()].filter((u) => u.role === role && u.pinHash && !u.deletedAt),
    );
  }

  create(user: NewUser): Promise<UserAccount> {
    return Promise.resolve(this.add({ ...user }));
  }

  update(id: string, patch: UserProfilePatch): Promise<UserAccount> {
    const current = this.rows.get(id);
    if (!current) throw new Error('not found');
    const next = { ...current, ...patch };
    this.rows.set(id, next);
    return Promise.resolve(next);
  }
}

interface TokenRow {
  id: string;
  sessionId: string;
  tokenHash: string;
  expiresAt: Date;
  usedAt: Date | null;
}

export class InMemorySessions implements SessionRepository {
  readonly sessions = new Map<string, LoginSession>();
  readonly tokens = new Map<string, TokenRow>();

  create(session: NewSession): Promise<LoginSession> {
    const row: LoginSession = {
      ...session,
      revokedAt: null,
      lastUsedAt: new Date(0),
      createdAt: new Date(0),
    };
    this.sessions.set(row.id, row);
    return Promise.resolve(row);
  }

  findById(id: string): Promise<LoginSession | null> {
    return Promise.resolve(this.sessions.get(id) ?? null);
  }

  listActive(userId: string, now: Date): Promise<LoginSession[]> {
    return Promise.resolve(
      [...this.sessions.values()].filter(
        (s) => s.userId === userId && !s.revokedAt && s.expiresAt > now,
      ),
    );
  }

  touch(id: string, at: Date): Promise<void> {
    const s = this.sessions.get(id);
    if (s) s.lastUsedAt = at;
    return Promise.resolve();
  }

  revoke(id: string, at: Date): Promise<void> {
    const s = this.sessions.get(id);
    if (s && !s.revokedAt) s.revokedAt = at;
    return Promise.resolve();
  }

  revokeAllForUser(userId: string, at: Date, exceptSessionId?: string): Promise<void> {
    for (const s of this.sessions.values()) {
      if (s.userId === userId && s.id !== exceptSessionId && !s.revokedAt) s.revokedAt = at;
    }
    return Promise.resolve();
  }

  addRefreshToken(token: {
    id: string;
    sessionId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    this.tokens.set(token.tokenHash, { ...token, usedAt: null });
    return Promise.resolve();
  }

  findRefreshToken(tokenHash: string): Promise<StoredRefreshToken | null> {
    const t = this.tokens.get(tokenHash);
    const session = t ? this.sessions.get(t.sessionId) : undefined;
    if (!t || !session) return Promise.resolve(null);
    return Promise.resolve({
      id: t.id,
      sessionId: t.sessionId,
      expiresAt: t.expiresAt,
      usedAt: t.usedAt,
      session: { ...session },
    });
  }

  markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    const t = [...this.tokens.values()].find((x) => x.id === id);
    if (!t || t.usedAt) return Promise.resolve(false);
    t.usedAt = at;
    return Promise.resolve(true);
  }
}

export class InMemoryVerificationTokens implements VerificationTokenRepository {
  readonly rows = new Map<string, StoredVerificationToken & { tokenHash: string }>();

  create(token: {
    id: string;
    userId: string;
    purpose: VerificationPurpose;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void> {
    this.rows.set(token.tokenHash, { ...token, usedAt: null });
    return Promise.resolve();
  }

  findByHash(tokenHash: string): Promise<StoredVerificationToken | null> {
    return Promise.resolve(this.rows.get(tokenHash) ?? null);
  }

  markUsed(id: string, at: Date): Promise<boolean> {
    const row = [...this.rows.values()].find((r) => r.id === id);
    if (!row || row.usedAt) return Promise.resolve(false);
    row.usedAt = at;
    return Promise.resolve(true);
  }

  invalidateAll(userId: string, purpose: VerificationPurpose, at: Date): Promise<void> {
    for (const row of this.rows.values()) {
      if (row.userId === userId && row.purpose === purpose && !row.usedAt) row.usedAt = at;
    }
    return Promise.resolve();
  }
}
