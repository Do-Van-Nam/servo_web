import { createHash, randomBytes } from 'node:crypto';

/** URL-safe random secret (refresh tokens, verification links, QR tokens). */
export const randomToken = (bytes = 48): string => randomBytes(bytes).toString('base64url');

/** SHA-256 hex digest: what we store instead of opaque tokens. */
export const sha256 = (value: string): string => createHash('sha256').update(value).digest('hex');
