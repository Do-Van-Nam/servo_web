import { z } from 'zod';
import { IdSchema, MoneySchema } from './common';
import { TableStatusSchema, ZoneSchema } from './enums';

export const TableSchema = z.object({
  id: IdSchema,
  name: z.string(),
  seats: z.number().int(),
  zone: ZoneSchema,
  status: TableStatusSchema,
  qrToken: z.string(),
  openOrders: z.number().int(),
});
export type Table = z.infer<typeof TableSchema>;

export const CreateTableRequestSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1)
    .max(12)
    .transform((v) => v.toUpperCase()),
  seats: z.coerce.number().int().min(1).max(40),
  zone: ZoneSchema,
});
export type CreateTableRequest = z.infer<typeof CreateTableRequestSchema>;

export const UpdateTableRequestSchema = CreateTableRequestSchema.partial();
export type UpdateTableRequest = z.infer<typeof UpdateTableRequestSchema>;

export const BillLineSchema = z.object({
  dishId: IdSchema,
  nameVi: z.string(),
  nameEn: z.string(),
  qty: z.number().int(),
  unitPrice: MoneySchema,
  total: MoneySchema,
});
export type BillLine = z.infer<typeof BillLineSchema>;

export const BillSchema = z.object({
  tableId: IdSchema,
  tableName: z.string(),
  orderIds: z.array(IdSchema),
  lines: z.array(BillLineSchema),
  subtotal: MoneySchema,
  vatRate: z.number(),
  vat: MoneySchema,
  total: MoneySchema,
});
export type Bill = z.infer<typeof BillSchema>;
