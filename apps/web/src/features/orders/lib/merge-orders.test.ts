import { describe, expect, it } from 'vitest';
import { mergeOrders } from './merge-orders';

describe('mergeOrders', () => {
  it('dedupes by id and sorts newest first', () => {
    const a = { id: 'a', createdAt: '2026-12-07T05:00:00.000Z' };
    const b = { id: 'b', createdAt: '2026-12-07T06:00:00.000Z' };
    const c = { id: 'c', createdAt: '2026-12-06T06:00:00.000Z' };
    expect(mergeOrders([a, c], undefined, [b, a]).map((o) => o.id)).toEqual(['b', 'a', 'c']);
  });
});
