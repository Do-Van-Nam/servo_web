import { CreateReservationRequestSchema } from '@servo/contracts';
import { z } from 'zod';

/** Contact part of the booking form (date / time / party / zone live in component state). */
export const BookingContactSchema = CreateReservationRequestSchema.pick({
  name: true,
  phone: true,
  note: true,
}).extend({
  // Optional e-mail: an empty input means "no e-mail".
  email: z.union([z.literal(''), z.email({ error: 'invalid_email' })]).optional(),
});
export type BookingContactInput = z.input<typeof BookingContactSchema>;
export type BookingContact = z.output<typeof BookingContactSchema>;
