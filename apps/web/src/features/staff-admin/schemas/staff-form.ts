import { CreateStaffRequestSchema, StaffRoleSchema, ShiftSchema } from '@servo/contracts';
import { z } from 'zod';

const base = CreateStaffRequestSchema.shape;

/**
 * Add / edit staff form. PIN is optional text: empty = keep / no PIN, otherwise exactly 4 digits.
 * Output matches `CreateStaffRequest` (pin omitted when empty).
 */
export const staffFormSchema = z
  .object({
    name: base.name,
    email: base.email,
    phone: base.phone,
    role: StaffRoleSchema,
    shift: ShiftSchema,
    pin: z.string().regex(/^(\d{4})?$/, { error: 'invalid_pin' }),
  })
  .transform(({ pin, ...rest }) => (pin ? { ...rest, pin } : rest));

export type StaffFormInput = z.input<typeof staffFormSchema>;
export type StaffFormOutput = z.output<typeof staffFormSchema>;
