import { describe, expect, it } from 'vitest';
import {
  computeAvailability,
  freeTables,
  reservationCode,
  slotInstant,
  toMinutes,
} from './availability';

const tables = [
  { id: 't2', seats: 2 },
  { id: 't4', seats: 4 },
  { id: 't6', seats: 6 },
];

describe('freeTables', () => {
  it('returns fitting tables, smallest first', () => {
    expect(freeTables(tables, [], '18:00', 3, 120).map((t) => t.id)).toEqual(['t4', 't6']);
  });

  it('excludes tables held within the hold window (exclusive bound)', () => {
    const bookings = [{ tableId: 't4', time: '17:00' }];
    expect(freeTables(tables, bookings, '18:30', 3, 120).map((t) => t.id)).toEqual(['t6']);
    expect(freeTables(tables, bookings, '19:00', 3, 120).map((t) => t.id)).toEqual(['t4', 't6']);
  });

  it('ignores bookings without a table', () => {
    expect(freeTables(tables, [{ tableId: null, time: '18:00' }], '18:00', 6, 120)).toHaveLength(1);
  });
});

describe('computeAvailability', () => {
  const base = {
    date: '2026-12-08',
    slots: ['11:00', '18:00', '18:30'],
    tables: [{ id: 'vip', seats: 8 }],
    partySize: 6,
    holdMinutes: 120,
    now: new Date('2026-12-08T04:30:00Z'), // 11:30 local
  };

  it('marks past slots unavailable (UTC+7)', () => {
    const slots = computeAvailability({ ...base, bookings: [] });
    expect(slots).toEqual([
      { time: '11:00', available: false },
      { time: '18:00', available: true },
      { time: '18:30', available: true },
    ]);
  });

  it('marks slots full when the only fitting table is held', () => {
    const slots = computeAvailability({ ...base, bookings: [{ tableId: 'vip', time: '17:30' }] });
    expect(slots.map((s) => s.available)).toEqual([false, false, false]);
  });
});

describe('helpers', () => {
  it('converts local slots', () => {
    expect(toMinutes('18:30')).toBe(1_110);
    expect(slotInstant('2026-12-08', '18:00').toISOString()).toBe('2026-12-08T11:00:00.000Z');
  });
  it('builds DB codes in range', () => {
    expect(reservationCode(() => 0)).toBe('DB1000');
    expect(reservationCode(() => 0.9999)).toBe('DB9999');
  });
});
