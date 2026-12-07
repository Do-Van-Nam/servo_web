import { z } from 'zod';
import { CursorQuerySchema, IdSchema, IsoDateTimeSchema, MoneySchema, PhoneSchema } from './common';
import {
  FulfilmentSchema,
  OrderSourceSchema,
  OrderStatusSchema,
  PaymentMethodSchema,
  PaymentStatusSchema,
} from './enums';

/** Quick kitchen notes from the design (`NOTES`). Free text is also accepted. */
export const ORDER_NOTE_PRESETS = [
  { key: 'not_spicy', vi: 'Không cay', en: 'Not spicy' },
  { key: 'less_ice', vi: 'Ít đá', en: 'Less ice' },
  { key: 'no_onion', vi: 'Không hành', en: 'No onion' },
  { key: 'extra_veggies', vi: 'Thêm rau', en: 'Extra veggies' },
  { key: 'serve_first', vi: 'Mang ra trước', en: 'Serve first' },
] as const;

export const OrderLineInputSchema = z.object({
  dishId: IdSchema,
  qty: z.number().int().min(1).max(50),
  notes: z.array(z.string().trim().min(1).max(60)).max(8).default([]),
});
export type OrderLineInput = z.infer<typeof OrderLineInputSchema>;

export const OrderItemSchema = z.object({
  id: IdSchema,
  dishId: IdSchema,
  nameVi: z.string(),
  nameEn: z.string(),
  unitPrice: MoneySchema,
  qty: z.number().int(),
  notes: z.array(z.string()),
});
export type OrderItem = z.infer<typeof OrderItemSchema>;

export const OrderSchema = z.object({
  id: IdSchema,
  number: z.number().int(),
  /** Human code: `1042` for POS/QR, `W1051` for web orders. */
  code: z.string(),
  source: OrderSourceSchema,
  fulfilment: FulfilmentSchema,
  status: OrderStatusSchema,
  tableId: IdSchema.nullable(),
  tableName: z.string().nullable(),
  waiterId: IdSchema.nullable(),
  waiterName: z.string().nullable(),
  customerName: z.string().nullable(),
  customerPhone: z.string().nullable(),
  deliveryAddress: z.string().nullable(),
  paymentMethod: PaymentMethodSchema.nullable(),
  paymentStatus: PaymentStatusSchema,
  items: z.array(OrderItemSchema),
  subtotal: MoneySchema,
  deliveryFee: MoneySchema,
  vat: MoneySchema,
  total: MoneySchema,
  createdAt: IsoDateTimeSchema,
  acceptedAt: IsoDateTimeSchema.nullable(),
  readyAt: IsoDateTimeSchema.nullable(),
  servedAt: IsoDateTimeSchema.nullable(),
});
export type Order = z.infer<typeof OrderSchema>;

export const OrderQuerySchema = CursorQuerySchema.extend({
  status: z
    .union([OrderStatusSchema, z.array(OrderStatusSchema)])
    .transform((v) => (Array.isArray(v) ? v : [v]))
    .optional(),
  source: OrderSourceSchema.optional(),
  tableId: IdSchema.optional(),
});
export type OrderQuery = z.infer<typeof OrderQuerySchema>;

/** Waiter app (POS) order at a table. */
export const CreatePosOrderRequestSchema = z.object({
  tableId: IdSchema,
  lines: z.array(OrderLineInputSchema).min(1).max(60),
});
export type CreatePosOrderRequest = z.infer<typeof CreatePosOrderRequestSchema>;

/** Customer website checkout. */
export const PlaceWebOrderRequestSchema = z
  .object({
    fulfilment: z.enum(['DELIVERY', 'PICKUP']),
    customerName: z.string().trim().min(2).max(80),
    customerPhone: PhoneSchema,
    customerEmail: z.email().optional(),
    deliveryAddress: z.string().trim().max(240).optional(),
    paymentMethod: PaymentMethodSchema,
    lines: z.array(OrderLineInputSchema).min(1).max(60),
  })
  .refine((v) => v.fulfilment !== 'DELIVERY' || (v.deliveryAddress?.length ?? 0) >= 5, {
    path: ['deliveryAddress'],
    message: 'delivery_address_required',
  });
export type PlaceWebOrderRequest = z.infer<typeof PlaceWebOrderRequestSchema>;

export const PlacedOrderSchema = z.object({
  order: OrderSchema,
  /** Secret used to track a guest order (`/public/orders/:code?token=`). */
  trackingToken: z.string(),
});
export type PlacedOrder = z.infer<typeof PlacedOrderSchema>;

export const TrackOrderQuerySchema = z.object({ token: z.string().min(16).max(128) });
export type TrackOrderQuery = z.infer<typeof TrackOrderQuerySchema>;

export const OrderActionSchema = z.enum(['accept', 'complete', 'serve', 'cancel']);
export type OrderAction = z.infer<typeof OrderActionSchema>;

export const GuestOrderRefSchema = z.object({ code: z.string(), token: z.string() });
export type GuestOrderRef = z.infer<typeof GuestOrderRefSchema>;
