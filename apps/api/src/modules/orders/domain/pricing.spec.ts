import { ErrorCode } from '@servo/contracts';
import { describe, expect, it } from 'vitest';
import { buildBill } from './bill';
import { type DishSnapshotSource, priceOrder } from './pricing';

const dish = (
  id: string,
  price: number,
  extra: Partial<DishSnapshotSource> = {},
): DishSnapshotSource => ({
  id,
  nameVi: `Món ${id}`,
  nameEn: `Dish ${id}`,
  price,
  inStock: true,
  deletedAt: null,
  ...extra,
});

describe('priceOrder', () => {
  const dishes = [dish('a', 85_000), dish('b', 45_000)];

  it('snapshots catalogue prices and recomputes totals (VAT on food only)', () => {
    const priced = priceOrder(
      [
        { dishId: 'a', qty: 2, notes: ['Không cay'] },
        { dishId: 'b', qty: 1, notes: [] },
      ],
      dishes,
      0.08,
      20_000,
    );
    expect(priced.lines).toEqual([
      {
        dishId: 'a',
        nameVi: 'Món a',
        nameEn: 'Dish a',
        unitPrice: 85_000,
        qty: 2,
        notes: ['Không cay'],
      },
      { dishId: 'b', nameVi: 'Món b', nameEn: 'Dish b', unitPrice: 45_000, qty: 1, notes: [] },
    ]);
    expect(priced).toMatchObject({
      subtotal: 215_000,
      deliveryFee: 20_000,
      vat: 17_200,
      total: 252_200,
    });
  });

  it('rejects empty carts', () => {
    expect(() => priceOrder([], dishes, 0.08)).toThrow(
      expect.objectContaining({ code: ErrorCode.CART_EMPTY }),
    );
  });

  it.each([
    ['unknown', [dish('a', 1_000)]],
    ['out of stock', [dish('x', 1_000, { inStock: false })]],
    ['deleted', [dish('x', 1_000, { deletedAt: new Date() })]],
  ])('rejects %s dishes', (_label, catalogue) => {
    expect(() => priceOrder([{ dishId: 'x', qty: 1, notes: [] }], catalogue, 0.08)).toThrow(
      expect.objectContaining({ code: ErrorCode.DISH_UNAVAILABLE }),
    );
  });
});

describe('buildBill', () => {
  it('merges identical dish + price across rounds and applies VAT', () => {
    const item = (dishId: string, qty: number, unitPrice: number) => ({
      dishId,
      nameVi: dishId,
      nameEn: dishId,
      qty,
      unitPrice,
    });
    const bill = buildBill(
      [
        { items: [item('pho', 2, 65_000), item('tra', 1, 15_000)] },
        { items: [item('pho', 1, 65_000)] },
      ],
      0.08,
    );
    expect(bill.lines).toEqual([
      { dishId: 'pho', nameVi: 'pho', nameEn: 'pho', qty: 3, unitPrice: 65_000, total: 195_000 },
      { dishId: 'tra', nameVi: 'tra', nameEn: 'tra', qty: 1, unitPrice: 15_000, total: 15_000 },
    ]);
    expect(bill).toMatchObject({ subtotal: 210_000, vat: 16_800, total: 226_800 });
  });
});
