import { describe, expect, it } from 'vitest';
import { evaluateRefresh, type StoredRefreshToken } from './session';

const now = new Date('2026-12-07T10:00:00Z');
const later = new Date('2026-12-30T00:00:00Z');

const token = (patch: Partial<StoredRefreshToken> = {}, sessionPatch = {}): StoredRefreshToken => ({
  id: 't1',
  sessionId: 's1',
  expiresAt: later,
  usedAt: null,
  session: {
    id: 's1',
    userId: 'u1',
    userAgent: null,
    ip: null,
    expiresAt: later,
    revokedAt: null,
    lastUsedAt: now,
    createdAt: now,
    ...sessionPatch,
  },
  ...patch,
});

describe('evaluateRefresh', () => {
  it('accepts an unused, unexpired token of a live session', () => {
    expect(evaluateRefresh(token(), now)).toBe('ok');
  });

  it('flags a token that was already exchanged as reuse', () => {
    expect(evaluateRefresh(token({ usedAt: now }), now)).toBe('reused');
  });

  it('rejects expired tokens and sessions', () => {
    expect(evaluateRefresh(token({ expiresAt: now }), now)).toBe('expired');
    expect(evaluateRefresh(token({}, { expiresAt: now }), now)).toBe('expired');
  });

  it('rejects tokens of a revoked family before anything else', () => {
    expect(evaluateRefresh(token({ usedAt: now }, { revokedAt: now }), now)).toBe('revoked');
  });
});
