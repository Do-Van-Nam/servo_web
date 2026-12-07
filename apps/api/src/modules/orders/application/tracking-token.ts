import { createHash, randomBytes, timingSafeEqual } from 'node:crypto';

/** Opaque guest tracking secret; only its SHA-256 is stored. */
export const newTrackingToken = (): string => randomBytes(24).toString('base64url');

export const hashToken = (token: string): string =>
  createHash('sha256').update(token).digest('hex');

export function tokenMatches(token: string, hash: string | null): boolean {
  if (!hash) return false;
  const a = Buffer.from(hashToken(token));
  const b = Buffer.from(hash);
  return a.length === b.length && timingSafeEqual(a, b);
}
