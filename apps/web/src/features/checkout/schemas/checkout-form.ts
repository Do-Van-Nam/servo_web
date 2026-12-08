import { PaymentMethodSchema, PhoneSchema } from '@servo/contracts';
import { z } from 'zod';

/** Checkout contact + payment (cart lines are added on submit). Mirrors PlaceWebOrderRequest. */
export const CheckoutFormSchema = z
  .object({
    fulfilment: z.enum(['DELIVERY', 'PICKUP']),
    customerName: z.string().trim().min(2).max(80),
    customerPhone: PhoneSchema,
    customerEmail: z.union([z.literal(''), z.email({ error: 'invalid_email' })]).optional(),
    deliveryAddress: z.string().trim().max(240).optional(),
    paymentMethod: PaymentMethodSchema.optional().refine((v) => v !== undefined, {
      error: 'required',
    }),
  })
  .refine((v) => v.fulfilment !== 'DELIVERY' || (v.deliveryAddress?.trim().length ?? 0) >= 5, {
    path: ['deliveryAddress'],
    error: 'delivery_address_required',
  });

export type CheckoutFormInput = z.input<typeof CheckoutFormSchema>;
export type CheckoutFormValues = z.output<typeof CheckoutFormSchema>;
