import { Inject, Injectable, Logger } from '@nestjs/common';
import { CLOCK, type Clock } from '@/core/clock/clock';
import { sha256 } from '@/core/crypto/tokens';
import { refreshReused, sessionExpired } from '../../domain/auth.errors';
import {
  SESSION_REPOSITORY,
  type SessionRepository,
  USER_REPOSITORY,
  type UserRepository,
} from '../../domain/repositories';
import { evaluateRefresh } from '../../domain/session';
import { isActive } from '../../domain/user';
import { type IssuedSession } from '../ports';
import { SessionIssuer } from '../session-issuer';

/** Rotates a refresh token; a replayed token revokes its whole family (D21). */
@Injectable()
export class RefreshUseCase {
  private readonly logger = new Logger(RefreshUseCase.name);

  constructor(
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(CLOCK) private readonly clock: Clock,
    private readonly issuer: SessionIssuer,
  ) {}

  async execute(refreshToken: string): Promise<IssuedSession> {
    const now = this.clock.now();
    const stored = await this.sessions.findRefreshToken(sha256(refreshToken));
    if (!stored) throw sessionExpired();

    const verdict = evaluateRefresh(stored, now);
    if (verdict === 'reused') return this.revokeFamily(stored.sessionId, now);
    if (verdict !== 'ok') throw sessionExpired();
    // Lost a race with a concurrent exchange of the same token: also a replay.
    if (!(await this.sessions.markRefreshTokenUsed(stored.id, now))) {
      return this.revokeFamily(stored.sessionId, now);
    }

    const user = await this.users.findById(stored.session.userId);
    if (!user || !isActive(user)) {
      await this.sessions.revoke(stored.sessionId, now);
      throw sessionExpired();
    }
    await this.sessions.touch(stored.sessionId, now);
    return this.issuer.mint(user, stored.sessionId, stored.session.expiresAt);
  }

  private async revokeFamily(sessionId: string, now: Date): Promise<never> {
    await this.sessions.revoke(sessionId, now);
    this.logger.warn(`refresh token reuse detected, session ${sessionId} revoked`);
    throw refreshReused();
  }
}
