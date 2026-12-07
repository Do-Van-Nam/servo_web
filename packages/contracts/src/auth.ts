import { z } from 'zod';
import { IdSchema, IsoDateTimeSchema, PhoneSchema } from './common';
import { LocaleSchema, RoleSchema, ShiftSchema } from './enums';

/** ≥ 8 chars, at least one letter and one digit. */
export const PasswordSchema = z
  .string()
  .min(8, { error: 'password_too_short' })
  .max(128)
  .regex(/[A-Za-z]/, { error: 'password_needs_letter' })
  .regex(/\d/, { error: 'password_needs_digit' });

export const EmailSchema = z.email({ error: 'invalid_email' }).trim().toLowerCase().max(254);

export const UserSchema = z.object({
  id: IdSchema,
  email: z.string(),
  name: z.string(),
  phone: z.string().nullable(),
  role: RoleSchema,
  shift: ShiftSchema.nullable(),
  locale: LocaleSchema,
  emailVerified: z.boolean(),
  createdAt: IsoDateTimeSchema,
});
export type User = z.infer<typeof UserSchema>;

export const RegisterRequestSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: EmailSchema,
  phone: PhoneSchema.optional(),
  password: PasswordSchema,
  locale: LocaleSchema.default('vi'),
});
export type RegisterRequest = z.infer<typeof RegisterRequestSchema>;

export const LoginRequestSchema = z.object({
  email: EmailSchema,
  password: z.string().min(1).max(128),
});
export type LoginRequest = z.infer<typeof LoginRequestSchema>;

/** Mobile staff app: 4-digit PIN chosen per staff member. */
export const PinLoginRequestSchema = z.object({
  role: RoleSchema,
  pin: z.string().regex(/^\d{4}$/, { error: 'invalid_pin' }),
});
export type PinLoginRequest = z.infer<typeof PinLoginRequestSchema>;

export const AuthResponseSchema = z.object({
  user: UserSchema,
  /** Access token expiry; tokens themselves travel in httpOnly cookies. */
  accessTokenExpiresAt: IsoDateTimeSchema,
});
export type AuthResponse = z.infer<typeof AuthResponseSchema>;

/** Mobile clients cannot use cookies reliably: they receive tokens in the body. */
export const TokenAuthResponseSchema = AuthResponseSchema.extend({
  accessToken: z.string(),
  refreshToken: z.string(),
});
export type TokenAuthResponse = z.infer<typeof TokenAuthResponseSchema>;

export const RefreshRequestSchema = z.object({ refreshToken: z.string().optional() });
export type RefreshRequest = z.infer<typeof RefreshRequestSchema>;

export const TokenRequestSchema = z.object({ token: z.string().min(16).max(256) });
export type TokenRequest = z.infer<typeof TokenRequestSchema>;

export const EmailRequestSchema = z.object({ email: EmailSchema });
export type EmailRequest = z.infer<typeof EmailRequestSchema>;

export const ResetPasswordRequestSchema = z.object({
  token: z.string().min(16).max(256),
  password: PasswordSchema,
});
export type ResetPasswordRequest = z.infer<typeof ResetPasswordRequestSchema>;

export const ChangePasswordRequestSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: PasswordSchema,
});
export type ChangePasswordRequest = z.infer<typeof ChangePasswordRequestSchema>;

export const UpdateProfileRequestSchema = z.object({
  name: z.string().trim().min(2).max(80).optional(),
  phone: PhoneSchema.nullable().optional(),
  locale: LocaleSchema.optional(),
});
export type UpdateProfileRequest = z.infer<typeof UpdateProfileRequestSchema>;

export const SessionSchema = z.object({
  id: IdSchema,
  userAgent: z.string().nullable(),
  ip: z.string().nullable(),
  createdAt: IsoDateTimeSchema,
  lastUsedAt: IsoDateTimeSchema,
  current: z.boolean(),
});
export type Session = z.infer<typeof SessionSchema>;

export const CsrfResponseSchema = z.object({ csrfToken: z.string() });
export type CsrfResponse = z.infer<typeof CsrfResponseSchema>;

/** Cookie / header names shared by API and web. */
export const AUTH_COOKIES = {
  access: 'sv_at',
  refresh: 'sv_rt',
  csrf: 'sv_csrf',
  guestOrders: 'sv_orders',
} as const;
export const CSRF_HEADER = 'x-csrf-token';
export const REQUEST_ID_HEADER = 'x-request-id';

/**
 * `POST /auth/refresh`: browsers (cookie) get the user + expiry and fresh cookies; mobile clients
 * that sent `refreshToken` in the body also receive the rotated tokens in the body.
 */
export const RefreshResponseSchema = AuthResponseSchema.extend({
  accessToken: z.string().optional(),
  refreshToken: z.string().optional(),
});
export type RefreshResponse = z.infer<typeof RefreshResponseSchema>;
