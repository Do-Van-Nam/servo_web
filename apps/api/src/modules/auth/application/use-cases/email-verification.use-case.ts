import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@/core/clock/clock';
import { USER_REPOSITORY, type UserRepository } from '../../domain/repositories';
import { isActive } from '../../domain/user';
import { VerificationPurpose } from '../../domain/verification';
import { AUTH_MAILER, type AuthMailer } from '../ports';
import { VerificationLinks } from '../verification-links';

@Injectable()
export class VerifyEmailUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly links: VerificationLinks,
  ) {}

  async execute(token: string): Promise<void> {
    const stored = await this.links.consume(token, [VerificationPurpose.EMAIL_VERIFY]);
    await this.users.update(stored.userId, { emailVerifiedAt: this.clock.now() });
  }
}

/** Always succeeds (no account enumeration); sends only to unverified active accounts. */
@Injectable()
export class ResendVerificationUseCase {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(AUTH_MAILER) private readonly mailer: AuthMailer,
    private readonly links: VerificationLinks,
  ) {}

  async execute(email: string): Promise<void> {
    const user = await this.users.findByEmail(email);
    if (!user || !isActive(user) || user.emailVerifiedAt) return;
    const token = await this.links.issue(user.id, VerificationPurpose.EMAIL_VERIFY);
    await this.mailer.sendEmailVerification(user, token);
  }
}
