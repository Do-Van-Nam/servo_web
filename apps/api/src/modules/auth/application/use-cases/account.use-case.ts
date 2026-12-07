import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode, type UpdateProfileRequest } from '@servo/contracts';
import { CLOCK, type Clock } from '@/core/clock/clock';
import { AppError } from '@/core/errors/app-error';
import { sessionNotFound } from '../../domain/auth.errors';
import {
  SESSION_REPOSITORY,
  type SessionRepository,
  USER_REPOSITORY,
  type UserRepository,
} from '../../domain/repositories';
import { type LoginSession } from '../../domain/session';
import { isActive, type UserAccount } from '../../domain/user';

@Injectable()
export class GetMeUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  async execute(userId: string): Promise<UserAccount> {
    const user = await this.users.findById(userId);
    if (!user || !isActive(user))
      throw new AppError(ErrorCode.UNAUTHENTICATED, 'Account not found');
    return user;
  }
}

@Injectable()
export class UpdateProfileUseCase {
  constructor(@Inject(USER_REPOSITORY) private readonly users: UserRepository) {}

  execute(userId: string, input: UpdateProfileRequest): Promise<UserAccount> {
    return this.users.update(userId, {
      ...(input.name !== undefined ? { name: input.name } : {}),
      ...(input.phone !== undefined ? { phone: input.phone } : {}),
      ...(input.locale !== undefined ? { locale: input.locale } : {}),
    });
  }
}

@Injectable()
export class ListSessionsUseCase {
  constructor(
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(userId: string): Promise<LoginSession[]> {
    return this.sessions.listActive(userId, this.clock.now());
  }
}

@Injectable()
export class RevokeSessionUseCase {
  constructor(
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(userId: string, sessionId: string): Promise<void> {
    const session = await this.sessions.findById(sessionId);
    if (!session || session.userId !== userId) throw sessionNotFound();
    await this.sessions.revoke(sessionId, this.clock.now());
  }
}
