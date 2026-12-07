import { describe, expect, it } from 'vitest';
import {
  bucketize,
  byCategory,
  byPaymentMethod,
  csvRow,
  deltaPct,
  type SoldItem,
  topDishes,
} from './metrics';
import { localDateKey, localDayStart, localHour, periodFor } from './period';

describe('period (Asia/Ho_Chi_Minh, UTC+7)', () => {
  const now = new Date('2026-12-07T18:30:00Z'); // 01:30 on Dec 8 local

  it('maps instants to the local day and hour', () => {
    expect(localDateKey(now)).toBe('2026-12-08');
    expect(localHour(now)).toBe(1);
    expect(localDayStart(now).toISOString()).toBe('2026-12-07T17:00:00.000Z');
  });

  it('today = whole local day vs yesterday, hour buckets 10–21', () => {
    const p = periodFor('today', now);
    expect(p.from.toISOString()).toBe('2026-12-07T17:00:00.000Z');
    expect(p.to.toISOString()).toBe('2026-12-08T17:00:00.000Z');
    expect(p.prevFrom.toISOString()).toBe('2026-12-06T17:00:00.000Z');
    expect(p.bucket).toBe('hour');
    expect(p.keys).toEqual([
      '10',
      '11',
      '12',
      '13',
      '14',
      '15',
      '16',
      '17',
      '18',
      '19',
      '20',
      '21',
    ]);
  });

  it('7d = last 7 local days ending today, previous 7 days before', () => {
    const p = periodFor('7d', now);
    expect(p.keys).toHaveLength(7);
    expect(p.keys[0]).toBe('2026-12-02');
    expect(p.keys.at(-1)).toBe('2026-12-08');
    expect(p.prevTo.getTime()).toBe(p.from.getTime());
    expect(p.to.getTime() - p.from.getTime()).toBe(p.prevTo.getTime() - p.prevFrom.getTime());
  });
});

describe('metrics', () => {
  it('deltaPct rounds and returns null without baseline', () => {
    expect(deltaPct(112, 100)).toBe(12);
    expect(deltaPct(50, 200)).toBe(-75);
    expect(deltaPct(10, 0)).toBeNull();
  });

  it('bucketizes revenue and orders into fixed keys', () => {
    const at = (iso: string) => new Date(iso);
    const series = bucketize(
      ['11', '12'],
      'hour',
      [
        { at: at('2026-12-07T04:10:00Z'), amount: 100, method: 'CASH' }, // 11h local
        { at: at('2026-12-07T04:50:00Z'), amount: 50, method: 'CARD' },
        { at: at('2026-12-07T14:00:00Z'), amount: 999, method: 'CASH' }, // 21h, outside keys
      ],
      [at('2026-12-07T05:05:00Z')],
    );
    expect(series).toEqual([
      { key: '11', revenue: 150, orders: 0 },
      { key: '12', revenue: 0, orders: 1 },
    ]);
  });

  const item = (dishId: string, categoryId: string, qty: number, unitPrice: number): SoldItem => ({
    dishId,
    nameVi: dishId,
    nameEn: dishId,
    categoryId,
    categoryNameVi: categoryId,
    categoryNameEn: categoryId,
    qty,
    unitPrice,
  });

  it('ranks dishes and categories', () => {
    const items = [
      item('pho', 'mains', 3, 65_000),
      item('tra', 'drinks', 5, 15_000),
      item('pho', 'mains', 1, 65_000),
    ];
    expect(topDishes(items, 1)).toEqual([
      { dishId: 'tra', nameVi: 'tra', nameEn: 'tra', sold: 5, revenue: 75_000 },
    ]);
    expect(byCategory(items).map((c) => [c.categoryId, c.revenue, c.pct])).toEqual([
      ['mains', 260_000, 77.6],
      ['drinks', 75_000, 22.4],
    ]);
  });

  it('splits revenue by payment method', () => {
    const at = new Date();
    expect(
      byPaymentMethod([
        { at, amount: 300, method: 'CASH' },
        { at, amount: 100, method: 'CARD' },
        { at, amount: 50, method: null },
      ]),
    ).toEqual([
      { method: 'CASH', revenue: 300, pct: 75 },
      { method: 'CARD', revenue: 100, pct: 25 },
    ]);
  });

  it('quotes CSV fields', () => {
    expect(csvRow(['Phở, bò', 'say "hi"', 3])).toBe('"Phở, bò","say ""hi""",3');
  });
});
