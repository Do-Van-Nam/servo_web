import { z } from 'zod';
import { IdSchema, IsoDateTimeSchema, PhoneSchema } from './common';
import { EmailSchema } from './auth';
import { RoleSchema, ShiftSchema } from './enums';

export const StaffRoleSchema = RoleSchema.exclude(['CUSTOMER']);

export const StaffSchema = z.object({
  id: IdSchema,
  name: z.string(),
  email: z.string(),
  phone: z.string().nullable(),
  role: StaffRoleSchema,
  shift: ShiftSchema.nullable(),
  hasPin: z.boolean(),
  createdAt: IsoDateTimeSchema,
});
export type Staff = z.infer<typeof StaffSchema>;

export const CreateStaffRequestSchema = z.object({
  name: z.string().trim().min(2).max(80),
  email: EmailSchema,
  phone: PhoneSchema,
  role: StaffRoleSchema,
  shift: ShiftSchema,
  pin: z
    .string()
    .regex(/^\d{4}$/, { error: 'invalid_pin' })
    .optional(),
});
export type CreateStaffRequest = z.infer<typeof CreateStaffRequestSchema>;

export const UpdateStaffRequestSchema = CreateStaffRequestSchema.partial();
export type UpdateStaffRequest = z.infer<typeof UpdateStaffRequestSchema>;

export const StaffQuerySchema = z.object({
  role: StaffRoleSchema.optional(),
  q: z.string().trim().max(80).optional(),
});
export type StaffQuery = z.infer<typeof StaffQuerySchema>;

export const StaffListSchema = z.object({ items: z.array(StaffSchema) });
export type StaffList = z.infer<typeof StaffListSchema>;
