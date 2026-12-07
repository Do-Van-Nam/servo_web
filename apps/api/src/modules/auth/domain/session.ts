/** A login session = one refresh-token family (D21). */
export interface LoginSession {
  id: string;
  userId: string;
  userAgent: string | null;
  ip: string | null;
  expiresAt: Date;
  revokedAt: Date | null;
  lastUsedAt: Date;
  createdAt: Date;
}

export interface StoredRefreshToken {
  id: string;
  sessionId: string;
  expiresAt: Date;
  usedAt: Date | null;
  session: LoginSession;
}

export type RefreshVerdict = 'ok' | 'reused' | 'expired' | 'revoked';

/**
 * Pure rotation policy. A token that was already exchanged (`usedAt`) is a replay:
 * the caller must revoke the whole family, because either the legitimate client or an
 * attacker holds a stolen copy.
 */
export function evaluateRefresh(token: StoredRefreshToken, now: Date): RefreshVerdict {
  if (token.session.revokedAt !== null) return 'revoked';
  if (token.usedAt !== null) return 'reused';
  if (token.expiresAt <= now || token.session.expiresAt <= now) return 'expired';
  return 'ok';
}

export const isSessionActive = (session: LoginSession, now: Date): boolean =>
  session.revokedAt === null && session.expiresAt > now;
