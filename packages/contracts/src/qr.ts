import { z } from 'zod';
import { IdSchema, IsoDateTimeSchema, MoneySchema } from './common';
import { OrderLineInputSchema, OrderSchema } from './orders';
import { TableStatusSchema, ZoneSchema } from './enums';

export const QrTableSchema = z.object({
  id: IdSchema,
  name: z.string(),
  zone: ZoneSchema,
  seats: z.number().int(),
  status: TableStatusSchema,
});
export type QrTable = z.infer<typeof QrTableSchema>;

export const QrSessionSchema = z.object({
  table: QrTableSchema,
  /** Orders placed at this table since it was last freed (= "rounds"). */
  rounds: z.array(OrderSchema.extend({ round: z.number().int() })),
  subtotal: MoneySchema,
  vat: MoneySchema,
  total: MoneySchema,
  updatedAt: IsoDateTimeSchema,
});
export type QrSession = z.infer<typeof QrSessionSchema>;

export const QrPlaceOrderRequestSchema = z.object({
  lines: z.array(OrderLineInputSchema).min(1).max(60),
});
export type QrPlaceOrderRequest = z.infer<typeof QrPlaceOrderRequestSchema>;
