export const VerificationPurpose = {
  EMAIL_VERIFY: 'EMAIL_VERIFY',
  PASSWORD_RESET: 'PASSWORD_RESET',
  STAFF_INVITE: 'STAFF_INVITE',
} as const;
export type VerificationPurpose = (typeof VerificationPurpose)[keyof typeof VerificationPurpose];

/** Lifetime of each kind of one-time link. */
export const VERIFICATION_TTL_MS: Readonly<Record<VerificationPurpose, number>> = {
  EMAIL_VERIFY: 24 * 3_600_000,
  PASSWORD_RESET: 3_600_000,
  STAFF_INVITE: 7 * 24 * 3_600_000,
};

export interface StoredVerificationToken {
  id: string;
  userId: string;
  purpose: VerificationPurpose;
  expiresAt: Date;
  usedAt: Date | null;
}

export type VerificationVerdict = 'ok' | 'used' | 'expired' | 'wrong_purpose';

export function evaluateVerification(
  token: StoredVerificationToken,
  accepted: readonly VerificationPurpose[],
  now: Date,
): VerificationVerdict {
  if (!accepted.includes(token.purpose)) return 'wrong_purpose';
  if (token.usedAt !== null) return 'used';
  if (token.expiresAt <= now) return 'expired';
  return 'ok';
}
