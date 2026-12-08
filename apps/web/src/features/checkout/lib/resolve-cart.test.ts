import { describe, expect, it } from 'vitest';
import { type DishLike, resolveCart } from './resolve-cart';

const dish = (id: string, price: number, inStock = true): DishLike => ({
  id,
  nameVi: id,
  nameEn: id,
  price,
  inStock,
  imageUrl: null,
});

const catalog = new Map([
  ['pho', dish('pho', 85_000)],
  ['tea', dish('tea', 25_000)],
  ['crab', dish('crab', 320_000, false)],
]);

describe('resolveCart', () => {
  it('previews totals with VAT on food only and the delivery fee', () => {
    const cart = resolveCart(
      [
        { dishId: 'pho', qty: 2, notes: [] },
        { dishId: 'tea', qty: 1, notes: [] },
      ],
      catalog,
      { vatRate: 0.08, deliveryFee: 25_000, delivery: true, catalogReady: true },
    );
    expect(cart.count).toBe(3);
    expect(cart.totals).toEqual({
      subtotal: 195_000,
      deliveryFee: 25_000,
      vat: 15_600,
      total: 235_600,
    });
    expect(cart.blocked).toEqual([]);
  });

  it('charges no delivery fee for pickup', () => {
    const cart = resolveCart([{ dishId: 'pho', qty: 1, notes: [] }], catalog, {
      vatRate: 0.08,
      deliveryFee: 25_000,
      delivery: false,
      catalogReady: true,
    });
    expect(cart.totals.deliveryFee).toBe(0);
    expect(cart.totals.total).toBe(91_800);
  });

  it('blocks out-of-stock and unknown dishes once the catalog is ready', () => {
    const lines = [
      { dishId: 'crab', qty: 1, notes: [] },
      { dishId: 'gone', qty: 1, notes: [] },
    ];
    const loading = resolveCart(lines, catalog, {
      vatRate: 0.08,
      deliveryFee: 25_000,
      delivery: true,
      catalogReady: false,
    });
    expect(loading.blocked).toEqual([]);
    const ready = resolveCart(lines, catalog, {
      vatRate: 0.08,
      deliveryFee: 25_000,
      delivery: true,
      catalogReady: true,
    });
    expect(ready.blocked.map((l) => l.dishId)).toEqual(['crab', 'gone']);
    expect(ready.totals).toEqual({ subtotal: 0, deliveryFee: 0, vat: 0, total: 0 });
  });
});
