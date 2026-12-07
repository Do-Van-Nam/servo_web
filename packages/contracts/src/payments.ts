import { z } from 'zod';
import { IdSchema, IsoDateTimeSchema, MoneySchema } from './common';
import { PaymentMethodSchema } from './enums';
import { BillLineSchema } from './tables';

export const PaymentSchema = z.object({
  id: IdSchema,
  number: z.number().int(),
  /** Receipt number, e.g. `HD7412`. */
  code: z.string(),
  tableId: IdSchema.nullable(),
  tableName: z.string().nullable(),
  method: PaymentMethodSchema,
  lines: z.array(BillLineSchema),
  subtotal: MoneySchema,
  vat: MoneySchema,
  total: MoneySchema,
  cashierName: z.string().nullable(),
  createdAt: IsoDateTimeSchema,
});
export type Payment = z.infer<typeof PaymentSchema>;

export const CreatePaymentRequestSchema = z.object({
  tableId: IdSchema,
  method: PaymentMethodSchema,
});
export type CreatePaymentRequest = z.infer<typeof CreatePaymentRequestSchema>;

export const SendReceiptRequestSchema = z.object({ email: z.email() });
export type SendReceiptRequest = z.infer<typeof SendReceiptRequestSchema>;
