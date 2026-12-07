import { ErrorCode } from '@servo/contracts';
import { describe, expect, it } from 'vitest';
import { FakeClock, FakeHasher } from '../../../../../test/unit/fakes';
import { InMemorySessions, InMemoryUsers } from '../../../../../test/unit/auth-fakes';
import { SessionIssuer } from '../session-issuer';
import { LoginUseCase, PinLoginUseCase } from './login.use-case';

const setup = () => {
  const users = new InMemoryUsers();
  const sessions = new InMemorySessions();
  const issuer = new SessionIssuer(
    sessions,
    { sign: () => Promise.resolve({ token: 'at', expiresAt: new Date() }) },
    { refreshTokenTtlDays: 30 },
    new FakeClock(),
  );
  return { users, sessions, issuer, hasher: new FakeHasher() };
};
const client = { userAgent: null, ip: null };

describe('LoginUseCase', () => {
  it('signs in with the right password only', async () => {
    const { users, issuer, hasher } = setup();
    users.add({
      id: '0193a000-0000-7000-8000-00000000000a',
      email: 'a@servo.local',
      passwordHash: 'hashed:Secret123',
    });
    const login = new LoginUseCase(users, hasher, issuer);
    await expect(
      login.execute({ email: 'a@servo.local', password: 'bad' }, client),
    ).rejects.toMatchObject({
      code: ErrorCode.INVALID_CREDENTIALS,
    });
    await expect(
      login.execute({ email: 'x@servo.local', password: 'Secret123' }, client),
    ).rejects.toMatchObject({
      code: ErrorCode.INVALID_CREDENTIALS,
    });
    const ok = await login.execute({ email: 'a@servo.local', password: 'Secret123' }, client);
    expect(ok.user.email).toBe('a@servo.local');
  });

  it('refuses deleted accounts', async () => {
    const { users, issuer, hasher } = setup();
    users.add({
      id: '0193a000-0000-7000-8000-00000000000b',
      email: 'd@servo.local',
      passwordHash: 'hashed:Secret123',
      deletedAt: new Date(),
    });
    await expect(
      new LoginUseCase(users, hasher, issuer).execute(
        { email: 'd@servo.local', password: 'Secret123' },
        client,
      ),
    ).rejects.toMatchObject({ code: ErrorCode.INVALID_CREDENTIALS });
  });
});

describe('PinLoginUseCase', () => {
  it('matches the PIN within the requested role only', async () => {
    const { users, issuer, hasher } = setup();
    users.add({
      id: '0193a000-0000-7000-8000-00000000000c',
      email: 'w@servo.local',
      role: 'WAITER',
      pinHash: 'hashed:1111',
    });
    users.add({
      id: '0193a000-0000-7000-8000-00000000000d',
      email: 'c@servo.local',
      role: 'CHEF',
      pinHash: 'hashed:2222',
    });
    const pin = new PinLoginUseCase(users, hasher, issuer);
    expect((await pin.execute({ role: 'WAITER', pin: '1111' }, client)).user.email).toBe(
      'w@servo.local',
    );
    await expect(pin.execute({ role: 'WAITER', pin: '2222' }, client)).rejects.toMatchObject({
      code: ErrorCode.INVALID_CREDENTIALS,
    });
  });
});
