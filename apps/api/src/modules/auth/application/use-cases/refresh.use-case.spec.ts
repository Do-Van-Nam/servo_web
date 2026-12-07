import { ErrorCode } from '@servo/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import { FakeClock } from '../../../../../test/unit/fakes';
import { InMemorySessions, InMemoryUsers } from '../../../../../test/unit/auth-fakes';
import { type AccessTokenIssuer } from '../ports';
import { SessionIssuer } from '../session-issuer';
import { RefreshUseCase } from './refresh.use-case';

const accessTokens: AccessTokenIssuer = {
  sign: (identity) =>
    Promise.resolve({
      token: `at:${identity.sessionId}`,
      expiresAt: new Date('2026-12-07T10:15:00Z'),
    }),
};

describe('RefreshUseCase', () => {
  let users: InMemoryUsers;
  let sessions: InMemorySessions;
  let clock: FakeClock;
  let issuer: SessionIssuer;
  let refresh: RefreshUseCase;

  beforeEach(() => {
    users = new InMemoryUsers();
    sessions = new InMemorySessions();
    clock = new FakeClock();
    issuer = new SessionIssuer(sessions, accessTokens, { refreshTokenTtlDays: 30 }, clock);
    refresh = new RefreshUseCase(sessions, users, clock, issuer);
  });

  const signIn = () => {
    const user = users.add({ id: '0193a000-0000-7000-8000-000000000001', email: 'a@servo.local' });
    return issuer.start(user, { userAgent: 'vitest', ip: '127.0.0.1' });
  };

  it('rotates: returns a new refresh token in the same session', async () => {
    const first = await signIn();
    const second = await refresh.execute(first.refreshToken);
    expect(second.refreshToken).not.toBe(first.refreshToken);
    expect(second.sessionId).toBe(first.sessionId);
    expect(second.accessToken).toBe(`at:${first.sessionId}`);
  });

  it('detects reuse of a rotated token and revokes the whole family', async () => {
    const first = await signIn();
    const second = await refresh.execute(first.refreshToken);

    await expect(refresh.execute(first.refreshToken)).rejects.toMatchObject({
      code: ErrorCode.REFRESH_TOKEN_REUSED,
    });
    expect(sessions.sessions.get(first.sessionId)?.revokedAt).not.toBeNull();
    // The legitimate latest token is dead too.
    await expect(refresh.execute(second.refreshToken)).rejects.toMatchObject({
      code: ErrorCode.UNAUTHENTICATED,
    });
  });

  it('rejects unknown and expired tokens', async () => {
    await expect(refresh.execute('nope')).rejects.toMatchObject({
      code: ErrorCode.UNAUTHENTICATED,
    });
    const first = await signIn();
    clock.advance(31 * 86_400_000);
    await expect(refresh.execute(first.refreshToken)).rejects.toMatchObject({
      code: ErrorCode.UNAUTHENTICATED,
    });
  });

  it('revokes the session when the account was deleted', async () => {
    const first = await signIn();
    const user = [...users.rows.values()][0];
    if (user) user.deletedAt = clock.now();
    await expect(refresh.execute(first.refreshToken)).rejects.toMatchObject({
      code: ErrorCode.UNAUTHENTICATED,
    });
    expect(sessions.sessions.get(first.sessionId)?.revokedAt).not.toBeNull();
  });
});
