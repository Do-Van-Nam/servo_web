import { Injectable } from '@nestjs/common';
import { RoleSchema } from '@servo/contracts';
import { errors, jwtVerify, SignJWT } from 'jose';
import { z } from 'zod';
import { AppConfig } from '@/core/config/app-config';
import { type AuthUser } from './auth.types';

const ISSUER = 'servo-api';
const AUDIENCE = 'servo';

const ClaimsSchema = z.object({
  sub: z.uuid(),
  role: RoleSchema,
  sid: z.uuid(),
  typ: z.literal('access'),
});

export interface SignedAccessToken {
  token: string;
  expiresAt: Date;
}

/** HS256 JWT access tokens (D20). */
@Injectable()
export class AccessTokenService {
  private readonly key: Uint8Array;

  constructor(private readonly config: AppConfig) {
    this.key = new TextEncoder().encode(config.env.JWT_ACCESS_SECRET);
  }

  async sign(user: AuthUser, now: Date = new Date()): Promise<SignedAccessToken> {
    const issuedAt = Math.floor(now.getTime() / 1_000);
    const expiresAt = issuedAt + this.config.env.JWT_ACCESS_TTL_SECONDS;
    const token = await new SignJWT({ role: user.role, sid: user.sessionId, typ: 'access' })
      .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
      .setSubject(user.id)
      .setIssuer(ISSUER)
      .setAudience(AUDIENCE)
      .setIssuedAt(issuedAt)
      .setExpirationTime(expiresAt)
      .sign(this.key);
    return { token, expiresAt: new Date(expiresAt * 1_000) };
  }

  /** Returns the identity, or `null` for any invalid / expired token. */
  async verify(token: string): Promise<AuthUser | null> {
    try {
      const { payload } = await jwtVerify(token, this.key, {
        issuer: ISSUER,
        audience: AUDIENCE,
        algorithms: ['HS256'],
      });
      const claims = ClaimsSchema.parse(payload);
      return { id: claims.sub, role: claims.role, sessionId: claims.sid };
    } catch (error) {
      if (error instanceof errors.JOSEError || error instanceof z.ZodError) return null;
      throw error;
    }
  }
}
