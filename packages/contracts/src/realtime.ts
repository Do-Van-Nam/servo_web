import { z } from 'zod';
import { IdSchema } from './common';
import { OrderStatusSchema, TableStatusSchema } from './enums';
import { NotificationSchema } from './notifications';

/** Server-Sent Event names. Payloads are JSON in `data:`. */
export const RealtimeEvent = {
  ORDER_CREATED: 'order.created',
  ORDER_UPDATED: 'order.updated',
  TABLE_UPDATED: 'table.updated',
  PAYMENT_CREATED: 'payment.created',
  NOTIFICATION_CREATED: 'notification.created',
  PING: 'ping',
} as const;
export type RealtimeEvent = (typeof RealtimeEvent)[keyof typeof RealtimeEvent];

export const OrderEventSchema = z.object({
  orderId: IdSchema,
  code: z.string(),
  status: OrderStatusSchema,
  tableId: IdSchema.nullable(),
});
export type OrderEvent = z.infer<typeof OrderEventSchema>;

export const TableEventSchema = z.object({ tableId: IdSchema, status: TableStatusSchema });
export type TableEvent = z.infer<typeof TableEventSchema>;

export const PaymentEventSchema = z.object({
  paymentId: IdSchema,
  tableId: IdSchema.nullable(),
  total: z.number(),
});
export type PaymentEvent = z.infer<typeof PaymentEventSchema>;

export const NotificationEventSchema = z.object({
  notification: NotificationSchema,
  unread: z.number().int(),
});
export type NotificationEvent = z.infer<typeof NotificationEventSchema>;
