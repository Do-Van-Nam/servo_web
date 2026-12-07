import {
  EmailRequestSchema,
  LoginRequestSchema,
  PasswordSchema,
  PhoneSchema,
  RegisterRequestSchema,
} from '@servo/contracts';
import { z } from 'zod';

/** Form schemas reuse the API contracts; only UI-specific fields are added here. */
export const loginFormSchema = LoginRequestSchema;
export type LoginFormValues = z.input<typeof loginFormSchema>;

/** Phone is optional in the form: an empty input means "not provided". */
export const registerFormSchema = RegisterRequestSchema.extend({
  phone: z.union([z.literal(''), PhoneSchema]).optional(),
});
export type RegisterFormValues = z.input<typeof registerFormSchema>;

export const forgotFormSchema = EmailRequestSchema;
export type ForgotFormValues = z.input<typeof forgotFormSchema>;

export const resetFormSchema = z
  .object({ password: PasswordSchema, confirm: z.string() })
  .refine((v) => v.password === v.confirm, { path: ['confirm'], error: 'password_mismatch' });
export type ResetFormValues = z.input<typeof resetFormSchema>;
