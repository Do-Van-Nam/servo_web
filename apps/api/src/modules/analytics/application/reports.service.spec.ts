import { describe, expect, it } from 'vitest';
import { type RevenueEntry, type SoldItem } from '../domain/metrics';
import { type AnalyticsRepository } from './analytics.port';
import { ReportsService } from './reports.service';

const now = new Date('2026-12-07T08:00:00Z'); // 15:00 local
const at = (iso: string) => new Date(iso);

/** Today (Dec 7 local): 2 payments; yesterday: 1 payment. */
const revenue: RevenueEntry[] = [
  { at: at('2026-12-07T05:00:00Z'), amount: 300_000, method: 'CASH' },
  { at: at('2026-12-07T06:30:00Z'), amount: 100_000, method: 'BANK_QR' },
  { at: at('2026-12-06T05:00:00Z'), amount: 200_000, method: 'CASH' },
];
const orders = [at('2026-12-07T04:10:00Z'), at('2026-12-07T06:00:00Z'), at('2026-12-06T04:00:00Z')];
const items: SoldItem[] = [
  {
    dishId: 'd1',
    nameVi: 'Phở, bò',
    nameEn: 'Beef pho',
    categoryId: 'c1',
    categoryNameVi: 'Món chính',
    categoryNameEn: 'Mains',
    qty: 4,
    unitPrice: 65_000,
  },
];

const inRange = (d: Date, from: Date, to: Date) => d >= from && d < to;
const repo: AnalyticsRepository = {
  revenue: (from, to) => Promise.resolve(revenue.filter((r) => inRange(r.at, from, to))),
  orderTimes: (from, to) => Promise.resolve(orders.filter((d) => inRange(d, from, to))),
  soldItems: () => Promise.resolve(items),
  tableCounts: () => Promise.resolve([]),
  kitchenOrders: () => Promise.resolve([]),
  liveOrders: () => Promise.resolve([]),
};

describe('ReportsService', () => {
  const service = new ReportsService(repo);

  it('compares today with yesterday and buckets by local hour', async () => {
    const r = await service.report('today', now);
    expect(r).toMatchObject({
      bucket: 'hour',
      revenue: 400_000,
      revenueDeltaPct: 100,
      orders: 2,
      ordersDeltaPct: 100,
      avgOrderValue: 200_000,
      avgOrderValueDeltaPct: 0,
    });
    expect(r.series.find((s) => s.key === '12')).toEqual({
      key: '12',
      revenue: 300_000,
      orders: 0,
    });
    expect(r.series.find((s) => s.key === '13')).toEqual({
      key: '13',
      revenue: 100_000,
      orders: 1,
    });
    expect(r.byPaymentMethod).toEqual([
      { method: 'CASH', revenue: 300_000, pct: 75 },
      { method: 'BANK_QR', revenue: 100_000, pct: 25 },
    ]);
  });

  it('exports CSV with a BOM and quoted fields', async () => {
    const csv = await service.csv('7d', now);
    expect(csv.charCodeAt(0)).toBe(0xfeff);
    expect(csv).toContain('"Phở, bò",Beef pho,4,260000');
    expect(csv.split('\r\n')[1]).toMatch(/^7d,/);
  });
});
