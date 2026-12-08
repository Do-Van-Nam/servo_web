import { describe, expect, it } from 'vitest';
import { groupByColumn, isLate, nextStatus, waitedMinutes } from './kitchen';

const now = new Date('2026-12-07T12:00:00Z');
const ago = (min: number) => new Date(now.getTime() - min * 60_000).toISOString();

describe('kitchen helpers', () => {
  it('groups active orders by status, oldest first, ignoring served/cancelled', () => {
    const groups = groupByColumn([
      { id: 'a', status: 'PENDING', createdAt: ago(2) },
      { id: 'b', status: 'PENDING', createdAt: ago(9) },
      { id: 'c', status: 'COOKING', createdAt: ago(5) },
      { id: 'd', status: 'READY', createdAt: ago(20) },
      { id: 'e', status: 'SERVED', createdAt: ago(30) },
      { id: 'f', status: 'CANCELLED', createdAt: ago(1) },
    ]);
    expect(groups.PENDING.map((o) => o.id)).toEqual(['b', 'a']);
    expect(groups.COOKING.map((o) => o.id)).toEqual(['c']);
    expect(groups.READY.map((o) => o.id)).toEqual(['d']);
  });

  it('computes waited minutes without going negative', () => {
    expect(waitedMinutes({ createdAt: ago(14.9) }, now)).toBe(14);
    expect(waitedMinutes({ createdAt: ago(-1) }, now)).toBe(0);
  });

  it('flags pending/cooking orders at or past the threshold as late, never ready ones', () => {
    expect(isLate({ id: 'x', status: 'PENDING', createdAt: ago(15) }, now, 15)).toBe(true);
    expect(isLate({ id: 'x', status: 'COOKING', createdAt: ago(14) }, now, 15)).toBe(false);
    expect(isLate({ id: 'x', status: 'READY', createdAt: ago(60) }, now, 15)).toBe(false);
  });

  it('maps actions to the next column', () => {
    expect(nextStatus('accept')).toBe('COOKING');
    expect(nextStatus('complete')).toBe('READY');
  });
});
