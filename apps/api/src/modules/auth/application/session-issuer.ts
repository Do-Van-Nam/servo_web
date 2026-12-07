import { Inject, Injectable } from '@nestjs/common';
import { uuidv7 } from 'uuidv7';
import { CLOCK, type Clock } from '@/core/clock/clock';
import { randomToken, sha256 } from '@/core/crypto/tokens';
import { SESSION_REPOSITORY, type SessionRepository } from '../domain/repositories';
import { type UserAccount } from '../domain/user';
import {
  ACCESS_TOKEN_ISSUER,
  type AccessTokenIssuer,
  AUTH_SETTINGS,
  type AuthSettings,
  type ClientInfo,
  type IssuedSession,
} from './ports';

const DAY_MS = 86_400_000;

/** Creates sessions and mints access + refresh token pairs. */
@Injectable()
export class SessionIssuer {
  constructor(
    @Inject(SESSION_REPOSITORY) private readonly sessions: SessionRepository,
    @Inject(ACCESS_TOKEN_ISSUER) private readonly accessTokens: AccessTokenIssuer,
    @Inject(AUTH_SETTINGS) private readonly settings: AuthSettings,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  /** Starts a new session (new refresh-token family). */
  async start(user: UserAccount, client: ClientInfo): Promise<IssuedSession> {
    const now = this.clock.now();
    const session = await this.sessions.create({
      id: uuidv7(),
      userId: user.id,
      userAgent: client.userAgent?.slice(0, 300) ?? null,
      ip: client.ip,
      expiresAt: new Date(now.getTime() + this.settings.refreshTokenTtlDays * DAY_MS),
    });
    return this.mint(user, session.id, session.expiresAt);
  }

  /** Issues the next token pair of an existing session (rotation). */
  async mint(user: UserAccount, sessionId: string, sessionExpiresAt: Date): Promise<IssuedSession> {
    const refreshToken = randomToken();
    await this.sessions.addRefreshToken({
      id: uuidv7(),
      sessionId,
      tokenHash: sha256(refreshToken),
      expiresAt: sessionExpiresAt,
    });
    const access = await this.accessTokens.sign({ id: user.id, role: user.role, sessionId });
    return {
      user,
      sessionId,
      accessToken: access.token,
      accessTokenExpiresAt: access.expiresAt,
      refreshToken,
      refreshTokenExpiresAt: sessionExpiresAt,
    };
  }
}
