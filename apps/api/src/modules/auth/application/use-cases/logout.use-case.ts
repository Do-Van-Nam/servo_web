import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '@/core/clock/clock';
import { sha256 } from '@/core/crypto/tokens';
import { SESSION_REPOSITORY, type SessionRepository } from '../../domain/repositories';

/** Revokes the current session, identified by its refresh token or access-token session id. */
@Injectable()
export class LogoutUseCase {
  constructor(
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async execute(input: { refreshToken?: string; sessionId?: string }): Promise<void> {
    const now = this.clock.now();
    let sessionId = input.sessionId;
    if (!sessionId && input.refreshToken) {
      sessionId = (await this.sessions.findRefreshToken(sha256(input.refreshToken)))?.sessionId;
    }
    if (sessionId) await this.sessions.revoke(sessionId, now);
  }
}
