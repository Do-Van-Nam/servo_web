import { z } from 'zod';
import { IdSchema, MoneySchema } from './common';
import {
  OrderSourceSchema,
  OrderStatusSchema,
  PaymentMethodSchema,
  TableStatusSchema,
} from './enums';

export const DashboardSummarySchema = z.object({
  revenueToday: MoneySchema,
  revenueYesterday: MoneySchema,
  /** Percentage change vs. yesterday, rounded; null when yesterday is 0. */
  revenueDeltaPct: z.number().nullable(),
  ordersToday: z.number().int(),
  avgOrderValue: MoneySchema,
  tablesInUse: z.number().int(),
  tablesTotal: z.number().int(),
  occupancyPct: z.number().int(),
  ordersInKitchen: z.number().int(),
  lateOrders: z.number().int(),
  lateThresholdMinutes: z.number().int(),
});
export type DashboardSummary = z.infer<typeof DashboardSummarySchema>;

export const SeriesPointSchema = z.object({
  /** ISO date (day buckets) or hour `0`–`23` as string (hour buckets). */
  key: z.string(),
  revenue: MoneySchema,
  orders: z.number().int(),
});
export type SeriesPoint = z.infer<typeof SeriesPointSchema>;

export const RevenueByHourSchema = z.object({ points: z.array(SeriesPointSchema) });
export type RevenueByHour = z.infer<typeof RevenueByHourSchema>;

export const TopDishSchema = z.object({
  dishId: IdSchema,
  nameVi: z.string(),
  nameEn: z.string(),
  sold: z.number().int(),
  revenue: MoneySchema,
});
export type TopDish = z.infer<typeof TopDishSchema>;

export const TopDishesSchema = z.object({ items: z.array(TopDishSchema) });
export type TopDishes = z.infer<typeof TopDishesSchema>;

export const LiveOrderSchema = z.object({
  id: IdSchema,
  code: z.string(),
  where: z.string(),
  source: OrderSourceSchema,
  itemCount: z.number().int(),
  status: OrderStatusSchema,
  minutesAgo: z.number().int(),
});
export type LiveOrder = z.infer<typeof LiveOrderSchema>;

export const LiveOrdersSchema = z.object({ items: z.array(LiveOrderSchema) });
export type LiveOrders = z.infer<typeof LiveOrdersSchema>;

export const TableStatusBreakdownSchema = z.object({
  counts: z.record(TableStatusSchema, z.number().int()),
  total: z.number().int(),
});
export type TableStatusBreakdown = z.infer<typeof TableStatusBreakdownSchema>;

export const ReportRangeSchema = z.enum(['today', '7d', '30d']);
export type ReportRange = z.infer<typeof ReportRangeSchema>;

export const ReportQuerySchema = z.object({ range: ReportRangeSchema.default('7d') });
export type ReportQuery = z.infer<typeof ReportQuerySchema>;

const pct = z.number().nullable();

export const ReportSchema = z.object({
  range: ReportRangeSchema,
  from: z.string(),
  to: z.string(),
  bucket: z.enum(['hour', 'day']),
  revenue: MoneySchema,
  revenueDeltaPct: pct,
  orders: z.number().int(),
  ordersDeltaPct: pct,
  avgOrderValue: MoneySchema,
  avgOrderValueDeltaPct: pct,
  series: z.array(SeriesPointSchema),
  byCategory: z.array(
    z.object({
      categoryId: IdSchema,
      nameVi: z.string(),
      nameEn: z.string(),
      revenue: MoneySchema,
      pct: z.number(),
    }),
  ),
  byPaymentMethod: z.array(
    z.object({ method: PaymentMethodSchema, revenue: MoneySchema, pct: z.number() }),
  ),
  topDishes: z.array(TopDishSchema),
});
export type Report = z.infer<typeof ReportSchema>;
