import { ErrorCode } from '@servo/contracts';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  FakeClock,
  FakeHasher,
  FakeUnitOfWork,
  RecordingNotifier,
} from '../../../../../test/unit/fakes';
import {
  InMemorySessions,
  InMemoryUsers,
  InMemoryVerificationTokens,
} from '../../../../../test/unit/auth-fakes';
import { type UserAccount } from '../../domain/user';
import { VerificationPurpose } from '../../domain/verification';
import { type AuthMailer } from '../ports';
import { VerificationLinks } from '../verification-links';
import {
  ChangePasswordUseCase,
  ForgotPasswordUseCase,
  ResetPasswordUseCase,
} from './password.use-case';

class CapturingMailer implements AuthMailer {
  readonly resets: { user: UserAccount; token: string }[] = [];
  sendEmailVerification(): Promise<void> {
    return Promise.resolve();
  }
  sendPasswordReset(user: UserAccount, token: string): Promise<void> {
    this.resets.push({ user, token });
    return Promise.resolve();
  }
}

const USER_ID = '0193a000-0000-7000-8000-000000000002';

describe('password flows', () => {
  let users: InMemoryUsers;
  let sessions: InMemorySessions;
  let tokens: InMemoryVerificationTokens;
  let clock: FakeClock;
  let mailer: CapturingMailer;
  let links: VerificationLinks;
  const hasher = new FakeHasher();

  beforeEach(() => {
    users = new InMemoryUsers();
    sessions = new InMemorySessions();
    tokens = new InMemoryVerificationTokens();
    clock = new FakeClock();
    mailer = new CapturingMailer();
    links = new VerificationLinks(tokens, clock);
    users.add({ id: USER_ID, email: 'u@servo.local', passwordHash: 'hashed:OldPass123' });
  });

  const forgot = () => new ForgotPasswordUseCase(users, mailer, links);
  const reset = () =>
    new ResetPasswordUseCase(users, sessions, hasher, new FakeUnitOfWork(), clock, links);

  it('does not reveal unknown emails', async () => {
    await forgot().execute('nobody@servo.local');
    expect(mailer.resets).toHaveLength(0);
  });

  it('resets the password with a fresh link and revokes every session', async () => {
    await sessions.create({
      id: 's1',
      userId: USER_ID,
      userAgent: null,
      ip: null,
      expiresAt: new Date('2027-01-01'),
    });
    await forgot().execute('u@servo.local');
    const token = mailer.resets[0]?.token ?? '';
    await reset().execute({ token, password: 'NewPass123' });
    expect(users.rows.get(USER_ID)?.passwordHash).toBe('hashed:NewPass123');
    expect(users.rows.get(USER_ID)?.emailVerifiedAt).not.toBeNull();
    expect(sessions.sessions.get('s1')?.revokedAt).not.toBeNull();
  });

  it('rejects an expired link', async () => {
    await forgot().execute('u@servo.local');
    clock.advance(61 * 60_000);
    await expect(
      reset().execute({ token: mailer.resets[0]?.token ?? '', password: 'NewPass123' }),
    ).rejects.toMatchObject({ code: ErrorCode.TOKEN_EXPIRED });
  });

  it('rejects a link used twice and older links after a new request', async () => {
    await forgot().execute('u@servo.local');
    await forgot().execute('u@servo.local');
    const [older, newer] = mailer.resets.map((r) => r.token);
    await expect(
      reset().execute({ token: older ?? '', password: 'NewPass123' }),
    ).rejects.toMatchObject({
      code: ErrorCode.TOKEN_INVALID,
    });
    await reset().execute({ token: newer ?? '', password: 'NewPass123' });
    await expect(
      reset().execute({ token: newer ?? '', password: 'Other1234' }),
    ).rejects.toMatchObject({
      code: ErrorCode.TOKEN_INVALID,
    });
  });

  it('accepts staff invitation links but not email-verification links', async () => {
    const invite = await links.issue(USER_ID, VerificationPurpose.STAFF_INVITE);
    await reset().execute({ token: invite, password: 'Invited123' });
    const verify = await links.issue(USER_ID, VerificationPurpose.EMAIL_VERIFY);
    await expect(reset().execute({ token: verify, password: 'Nope12345' })).rejects.toMatchObject({
      code: ErrorCode.TOKEN_INVALID,
    });
  });

  it('change-password keeps the current session, revokes others and notifies', async () => {
    const expiresAt = new Date('2027-01-01');
    await sessions.create({ id: 'current', userId: USER_ID, userAgent: null, ip: null, expiresAt });
    await sessions.create({ id: 'other', userId: USER_ID, userAgent: null, ip: null, expiresAt });
    const notifier = new RecordingNotifier();
    const change = new ChangePasswordUseCase(users, sessions, hasher, clock, notifier);

    await expect(
      change.execute(
        { userId: USER_ID, sessionId: 'current' },
        { currentPassword: 'wrong', newPassword: 'NewPass123' },
      ),
    ).rejects.toMatchObject({ code: ErrorCode.INVALID_CREDENTIALS });

    await change.execute(
      { userId: USER_ID, sessionId: 'current' },
      { currentPassword: 'OldPass123', newPassword: 'NewPass123' },
    );
    expect(sessions.sessions.get('current')?.revokedAt).toBeNull();
    expect(sessions.sessions.get('other')?.revokedAt).not.toBeNull();
    expect(notifier.sent[0]).toMatchObject({
      type: 'ACCOUNT_SECURITY',
      recipients: { userIds: [USER_ID] },
    });
  });
});
