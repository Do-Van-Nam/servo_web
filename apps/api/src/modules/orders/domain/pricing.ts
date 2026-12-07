import { computeTotals, ErrorCode, type OrderLineInput, type Totals } from '@servo/contracts';
import { DomainError } from '@/core/errors/app-error';

export interface DishSnapshotSource {
  id: string;
  nameVi: string;
  nameEn: string;
  price: number;
  inStock: boolean;
  deletedAt: Date | null;
}

export interface PricedLine {
  dishId: string;
  nameVi: string;
  nameEn: string;
  unitPrice: number;
  qty: number;
  notes: string[];
}

export interface PricedOrder extends Totals {
  lines: PricedLine[];
}

/**
 * Snapshots name + price from the catalogue and recomputes totals. Client-sent prices are
 * never trusted (D13). Any unknown, deleted or out-of-stock dish fails the whole order.
 */
export function priceOrder(
  lines: readonly OrderLineInput[],
  dishes: readonly DishSnapshotSource[],
  vatRate: number,
  deliveryFee = 0,
): PricedOrder {
  if (lines.length === 0) throw new DomainError(ErrorCode.CART_EMPTY, 'Cart is empty');
  const byId = new Map(dishes.map((d) => [d.id, d]));
  const priced = lines.map((line): PricedLine => {
    const dish = byId.get(line.dishId);
    if (!dish || dish.deletedAt !== null || !dish.inStock) {
      throw new DomainError(ErrorCode.DISH_UNAVAILABLE, `Dish ${line.dishId} is unavailable`);
    }
    return {
      dishId: dish.id,
      nameVi: dish.nameVi,
      nameEn: dish.nameEn,
      unitPrice: dish.price,
      qty: line.qty,
      notes: [...line.notes],
    };
  });
  const subtotal = priced.reduce((sum, l) => sum + l.unitPrice * l.qty, 0);
  return { lines: priced, ...computeTotals(subtotal, vatRate, deliveryFee) };
}
