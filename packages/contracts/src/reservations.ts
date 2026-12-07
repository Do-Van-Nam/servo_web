import { z } from 'zod';
import {
  CursorQuerySchema,
  IdSchema,
  IsoDateSchema,
  IsoDateTimeSchema,
  PhoneSchema,
} from './common';
import { ReservationStatusSchema, ZoneSchema } from './enums';

export const SlotSchema = z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/);

export const AvailabilityQuerySchema = z.object({
  date: IsoDateSchema,
  partySize: z.coerce.number().int().min(1).max(20),
  zone: ZoneSchema,
});
export type AvailabilityQuery = z.infer<typeof AvailabilityQuerySchema>;

export const AvailabilitySchema = z.object({
  date: IsoDateSchema,
  slots: z.array(z.object({ time: SlotSchema, available: z.boolean() })),
});
export type Availability = z.infer<typeof AvailabilitySchema>;

export const CreateReservationRequestSchema = z.object({
  date: IsoDateSchema,
  time: SlotSchema,
  partySize: z.number().int().min(1).max(20),
  zone: ZoneSchema,
  name: z.string().trim().min(2).max(80),
  phone: PhoneSchema,
  email: z.email().optional(),
  note: z.string().trim().max(300).optional(),
});
export type CreateReservationRequest = z.infer<typeof CreateReservationRequestSchema>;

export const ReservationSchema = z.object({
  id: IdSchema,
  /** e.g. `DB4812` */
  code: z.string(),
  date: IsoDateSchema,
  time: SlotSchema,
  partySize: z.number().int(),
  zone: ZoneSchema,
  name: z.string(),
  phone: z.string(),
  note: z.string().nullable(),
  status: ReservationStatusSchema,
  tableName: z.string().nullable(),
  createdAt: IsoDateTimeSchema,
});
export type Reservation = z.infer<typeof ReservationSchema>;

export const ReservationQuerySchema = CursorQuerySchema.extend({
  date: IsoDateSchema.optional(),
  status: ReservationStatusSchema.optional(),
});
export type ReservationQuery = z.infer<typeof ReservationQuerySchema>;

export const UpdateReservationStatusRequestSchema = z.object({ status: ReservationStatusSchema });
export type UpdateReservationStatusRequest = z.infer<typeof UpdateReservationStatusRequestSchema>;
