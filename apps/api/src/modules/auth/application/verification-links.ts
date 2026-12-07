import { Inject, Injectable } from '@nestjs/common';
import { uuidv7 } from 'uuidv7';
import { CLOCK, type Clock } from '@/core/clock/clock';
import { randomToken, sha256 } from '@/core/crypto/tokens';
import { tokenExpired, tokenInvalid } from '../domain/auth.errors';
import {
  VERIFICATION_TOKEN_REPOSITORY,
  type VerificationTokenRepository,
} from '../domain/repositories';
import {
  evaluateVerification,
  type StoredVerificationToken,
  VERIFICATION_TTL_MS,
  type VerificationPurpose,
} from '../domain/verification';

/** Issues and consumes hashed one-time links (verify email, reset password, staff invite). */
@Injectable()
export class VerificationLinks {
  constructor(
    @Inject(VERIFICATION_TOKEN_REPOSITORY) private readonly tokens: VerificationTokenRepository,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async issue(userId: string, purpose: VerificationPurpose): Promise<string> {
    const now = this.clock.now();
    await this.tokens.invalidateAll(userId, purpose, now);
    const token = randomToken(32);
    await this.tokens.create({
      id: uuidv7(),
      userId,
      purpose,
      tokenHash: sha256(token),
      expiresAt: new Date(now.getTime() + VERIFICATION_TTL_MS[purpose]),
    });
    return token;
  }

  /** Validates and burns a token; throws TOKEN_INVALID / TOKEN_EXPIRED. */
  async consume(
    token: string,
    accepted: readonly VerificationPurpose[],
  ): Promise<StoredVerificationToken> {
    const now = this.clock.now();
    const stored = await this.tokens.findByHash(sha256(token));
    if (!stored) throw tokenInvalid();
    const verdict = evaluateVerification(stored, accepted, now);
    if (verdict === 'expired') throw tokenExpired();
    if (verdict !== 'ok') throw tokenInvalid();
    if (!(await this.tokens.markUsed(stored.id, now))) throw tokenInvalid();
    return stored;
  }
}
