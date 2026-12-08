import { ChangePasswordRequestSchema, LocaleSchema, PhoneSchema } from '@servo/contracts';
import { z } from 'zod';

/** Profile form: phone is optional text (empty → `null`, i.e. cleared). */
export const profileFormSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone: z
    .string()
    .trim()
    .refine((v) => v === '' || PhoneSchema.safeParse(v).success, { error: 'invalid_phone' })
    .transform((v) => (v === '' ? null : PhoneSchema.parse(v))),
  locale: LocaleSchema,
});
export type ProfileFormInput = z.input<typeof profileFormSchema>;
export type ProfileFormOutput = z.output<typeof profileFormSchema>;

export const passwordFormSchema = ChangePasswordRequestSchema;
export type PasswordFormValues = z.input<typeof passwordFormSchema>;
