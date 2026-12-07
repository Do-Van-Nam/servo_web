import { type PaymentMethod } from '@servo/contracts';
import { localDateKey, localHour } from './period';

export interface RevenueEntry {
  at: Date;
  amount: number;
  method: PaymentMethod | null;
}

export interface SoldItem {
  dishId: string;
  nameVi: string;
  nameEn: string;
  categoryId: string;
  categoryNameVi: string;
  categoryNameEn: string;
  qty: number;
  unitPrice: number;
}

export interface SeriesBucket {
  key: string;
  revenue: number;
  orders: number;
}

/** Percentage change rounded to an integer; `null` when there is no baseline. */
export function deltaPct(current: number, previous: number): number | null {
  if (previous === 0) return null;
  return Math.round(((current - previous) / previous) * 100);
}

export const sum = (values: readonly number[]): number => values.reduce((a, b) => a + b, 0);

export const average = (total: number, count: number): number =>
  count === 0 ? 0 : Math.round(total / count);

/** Share of `part` in `total`, one decimal. */
export const share = (part: number, total: number): number =>
  total === 0 ? 0 : Math.round((part / total) * 1_000) / 10;

/**
 * Fills the fixed `keys` (hours "10".."21" or local dates) with revenue and order counts.
 * Entries outside the keys (e.g. a late-night payment) are ignored for the chart only.
 */
export function bucketize(
  keys: readonly string[],
  bucket: 'hour' | 'day',
  revenue: readonly RevenueEntry[],
  orderTimes: readonly Date[],
): SeriesBucket[] {
  const keyOf = bucket === 'hour' ? (d: Date) => String(localHour(d)) : localDateKey;
  const map = new Map(keys.map((k) => [k, { key: k, revenue: 0, orders: 0 }]));
  for (const r of revenue) {
    const b = map.get(keyOf(r.at));
    if (b) b.revenue += r.amount;
  }
  for (const at of orderTimes) {
    const b = map.get(keyOf(at));
    if (b) b.orders += 1;
  }
  return keys.map((k) => map.get(k) ?? { key: k, revenue: 0, orders: 0 });
}

export interface DishSales {
  dishId: string;
  nameVi: string;
  nameEn: string;
  sold: number;
  revenue: number;
}

export function topDishes(items: readonly SoldItem[], limit: number): DishSales[] {
  const map = new Map<string, DishSales>();
  for (const i of items) {
    const row = map.get(i.dishId) ?? {
      dishId: i.dishId,
      nameVi: i.nameVi,
      nameEn: i.nameEn,
      sold: 0,
      revenue: 0,
    };
    row.sold += i.qty;
    row.revenue += i.qty * i.unitPrice;
    map.set(i.dishId, row);
  }
  return [...map.values()].sort((a, b) => b.sold - a.sold || b.revenue - a.revenue).slice(0, limit);
}

export interface CategorySales {
  categoryId: string;
  nameVi: string;
  nameEn: string;
  revenue: number;
  pct: number;
}

/** Revenue by category from item snapshots (pre-VAT), largest first. */
export function byCategory(items: readonly SoldItem[]): CategorySales[] {
  const map = new Map<string, Omit<CategorySales, 'pct'>>();
  for (const i of items) {
    const row = map.get(i.categoryId) ?? {
      categoryId: i.categoryId,
      nameVi: i.categoryNameVi,
      nameEn: i.categoryNameEn,
      revenue: 0,
    };
    row.revenue += i.qty * i.unitPrice;
    map.set(i.categoryId, row);
  }
  const rows = [...map.values()];
  const total = sum(rows.map((r) => r.revenue));
  return rows
    .map((r) => ({ ...r, pct: share(r.revenue, total) }))
    .sort((a, b) => b.revenue - a.revenue);
}

export function byPaymentMethod(
  revenue: readonly RevenueEntry[],
): { method: PaymentMethod; revenue: number; pct: number }[] {
  const map = new Map<PaymentMethod, number>();
  for (const r of revenue) {
    if (r.method) map.set(r.method, (map.get(r.method) ?? 0) + r.amount);
  }
  const total = sum([...map.values()]);
  return [...map.entries()]
    .map(([method, amount]) => ({ method, revenue: amount, pct: share(amount, total) }))
    .sort((a, b) => b.revenue - a.revenue);
}

/** RFC 4180 field quoting. */
export const csvField = (value: string | number): string => {
  const s = String(value);
  return /[",\r\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
};

export const csvRow = (values: readonly (string | number)[]): string =>
  values.map(csvField).join(',');
