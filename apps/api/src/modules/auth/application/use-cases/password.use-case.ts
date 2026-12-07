import { Inject, Injectable } from '@nestjs/common';
import {
  type ChangePasswordRequest,
  NotificationType,
  type ResetPasswordRequest,
} from '@servo/contracts';
import { CLOCK, type Clock } from '@/core/clock/clock';
import { PASSWORD_HASHER, type PasswordHasher } from '@/core/crypto/password-hasher';
import { UNIT_OF_WORK, type UnitOfWork } from '@/core/database/unit-of-work';
import { NOTIFIER, type Notifier } from '@/core/notify/notifier.port';
import { invalidCredentials, tokenInvalid } from '../../domain/auth.errors';
import {
  SESSION_REPOSITORY,
  type SessionRepository,
  USER_REPOSITORY,
  type UserRepository,
} from '../../domain/repositories';
import { isActive } from '../../domain/user';
import { VerificationPurpose } from '../../domain/verification';
import { AUTH_MAILER, type AuthMailer } from '../ports';
import { VerificationLinks } from '../verification-links';

/** Always succeeds (no account enumeration). */
@Injectable()
export class ForgotPasswordUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(AUTH_MAILER) private readonly mailer: AuthMailer,
    private readonly links: VerificationLinks,
  ) {}

  async execute(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);
    if (!user || !isActive(user)) return;
    const token = await this.links.issue(user.id, VerificationPurpose.PASSWORD_RESET);
    await this.mailer.sendPasswordReset(user, token);
  }
}

/** Reset link or staff invitation: sets the password, verifies the email, signs out everywhere. */
@Injectable()
export class ResetPasswordUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly links: VerificationLinks,
  ) {}

  async execute(input: ResetPasswordRequest): Promise<void> {
    const passwordHash = await this.hasher.hash(input.password);
    await this.uow.run(async () => {
      const now = this.clock.now();
      const stored = await this.links.consume(input.token, [
        VerificationPurpose.PASSWORD_RESET,
        VerificationPurpose.STAFF_INVITE,
      ]);
      const user = await this.users.findById(stored.userId);
      if (!user || !isActive(user)) throw tokenInvalid();
      await this.users.update(user.id, {
        passwordHash,
        ...(user.emailVerifiedAt ? {} : { emailVerifiedAt: now }),
      });
      await this.sessions.revokeAllForUser(user.id, now);
    });
  }
}

/** Requires the current password; keeps the current session, revokes all others. */
@Injectable()
export class ChangePasswordUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(NOTIFIER) private readonly notifier: Notifier,
  ) {}

  async execute(
    actor: { userId: string; sessionId: string },
    input: ChangePasswordRequest,
  ): Promise<void> {
    const user = await this.users.findById(actor.userId);
    if (
      !user?.passwordHash ||
      !(await this.hasher.verify(user.passwordHash, input.currentPassword))
    ) {
      throw invalidCredentials();
    }
    await this.users.update(user.id, { passwordHash: await this.hasher.hash(input.newPassword) });
    await this.sessions.revokeAllForUser(user.id, this.clock.now(), actor.sessionId);
    await this.notifier.notify({
      type: NotificationType.ACCOUNT_SECURITY,
      recipients: { userIds: [user.id] },
      params: { event: 'password_changed' },
      link: '/account',
    });
  }
}
