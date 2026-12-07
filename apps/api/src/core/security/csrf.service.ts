import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { AppConfig } from '@/core/config/app-config';

/** Signed double-submit CSRF tokens (D23): `<random>.<hmac(random)>`. */
@Injectable()
export class CsrfService {
  constructor(private readonly config: AppConfig) {}

  issue(): string {
    const nonce = randomBytes(32).toString('base64url');
    return `${nonce}.${this.sign(nonce)}`;
  }

  /** The header must equal the cookie and carry a valid signature. */
  verify(headerToken: string | undefined, cookieToken: string | undefined): boolean {
    if (!headerToken || !cookieToken) return false;
    if (!safeEqual(headerToken, cookieToken)) return false;
    const [nonce, signature, extra] = headerToken.split('.');
    if (!nonce || !signature || extra !== undefined) return false;
    return safeEqual(signature, this.sign(nonce));
  }

  private sign(nonce: string): string {
    return createHmac('sha256', this.config.env.CSRF_SECRET).update(nonce).digest('base64url');
  }
}

function safeEqual(a: string, b: string): boolean {
  const left = Buffer.from(a);
  const right = Buffer.from(b);
  return left.length === right.length && timingSafeEqual(left, right);
}
