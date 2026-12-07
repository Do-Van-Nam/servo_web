import { type BillLine, computeTotals, type Totals } from '@servo/contracts';

interface BillableItem {
  dishId: string;
  nameVi: string;
  nameEn: string;
  unitPrice: number;
  qty: number;
}

export interface BillSummary extends Omit<Totals, 'deliveryFee'> {
  lines: BillLine[];
}

/** Aggregates the items of several orders into bill lines (same dish + same price merge). */
export function buildBill(
  orders: readonly { items: readonly BillableItem[] }[],
  vatRate: number,
): BillSummary {
  const lines = new Map<string, BillLine>();
  for (const order of orders) {
    for (const item of order.items) {
      const key = `${item.dishId}:${item.unitPrice}`;
      const line = lines.get(key);
      if (line) {
        line.qty += item.qty;
        line.total += item.qty * item.unitPrice;
      } else {
        lines.set(key, {
          dishId: item.dishId,
          nameVi: item.nameVi,
          nameEn: item.nameEn,
          qty: item.qty,
          unitPrice: item.unitPrice,
          total: item.qty * item.unitPrice,
        });
      }
    }
  }
  const all = [...lines.values()];
  const { subtotal, vat, total } = computeTotals(
    all.reduce((sum, l) => sum + l.total, 0),
    vatRate,
  );
  return { lines: all, subtotal, vat, total };
}
