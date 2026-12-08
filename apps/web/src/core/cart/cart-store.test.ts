import { beforeEach, describe, expect, it } from 'vitest';
import { cartStore } from './cart-store';

describe('cartStore', () => {
  beforeEach(() => {
    window.localStorage.clear();
    cartStore.clear('web');
    cartStore.clear('qr:abc');
  });

  it('adds, increments and removes lines', () => {
    cartStore.add('web', 'd1', 1);
    cartStore.add('web', 'd1', 2);
    cartStore.add('web', 'd2', 1);
    expect(cartStore.getSnapshot('web')).toEqual([
      { dishId: 'd1', qty: 3, notes: [] },
      { dishId: 'd2', qty: 1, notes: [] },
    ]);
    cartStore.add('web', 'd1', -3);
    expect(cartStore.getSnapshot('web')).toEqual([{ dishId: 'd2', qty: 1, notes: [] }]);
  });

  it('keeps scopes separate and persists to localStorage', () => {
    cartStore.add('qr:abc', 'd9', 2);
    cartStore.setNotes('qr:abc', 'd9', ['not_spicy']);
    expect(cartStore.getSnapshot('web')).toEqual([]);
    expect(JSON.parse(window.localStorage.getItem('servo:cart:qr:abc') ?? '[]')).toEqual([
      { dishId: 'd9', qty: 2, notes: ['not_spicy'] },
    ]);
  });

  it('caps quantity at 50', () => {
    cartStore.setQty('web', 'd1', 80);
    expect(cartStore.getSnapshot('web')[0]?.qty).toBe(50);
  });
});
