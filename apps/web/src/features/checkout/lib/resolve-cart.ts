import { computeTotals, type Totals } from '@servo/contracts';

export interface CartLineLike {
  dishId: string;
  qty: number;
  notes: string[];
}

export interface DishLike {
  id: string;
  nameVi: string;
  nameEn: string;
  price: number;
  inStock: boolean;
  imageUrl: string | null;
}

export interface ResolvedLine<D extends DishLike = DishLike> {
  dishId: string;
  qty: number;
  notes: string[];
  /** `null` while the catalog is loading or when the dish no longer exists. */
  dish: D | null;
  /** In the catalog and in stock. */
  orderable: boolean;
  total: number;
}

export interface ResolvedCart<D extends DishLike = DishLike> {
  lines: ResolvedLine<D>[];
  count: number;
  /** Preview only — the API recomputes every amount (D13). */
  totals: Totals;
  /** Lines that cannot be ordered (deleted / out of stock). */
  blocked: ResolvedLine<D>[];
}

export interface ResolveOptions {
  vatRate: number;
  deliveryFee: number;
  delivery: boolean;
  /** True once the dish catalog has loaded: unknown dishes then count as removed. */
  catalogReady: boolean;
}

/** Joins cart lines with the dish catalog and previews totals (VAT on food only, D13). */
export function resolveCart<D extends DishLike>(
  lines: readonly CartLineLike[],
  byId: ReadonlyMap<string, D>,
  options: ResolveOptions,
): ResolvedCart<D> {
  const resolved = lines.map((line): ResolvedLine<D> => {
    const dish = byId.get(line.dishId) ?? null;
    const orderable = dish !== null && dish.inStock;
    return {
      dishId: line.dishId,
      qty: line.qty,
      notes: line.notes,
      dish,
      orderable,
      total: orderable ? dish.price * line.qty : 0,
    };
  });
  const subtotal = resolved.reduce((sum, l) => sum + l.total, 0);
  const fee = options.delivery && subtotal > 0 ? options.deliveryFee : 0;
  return {
    lines: resolved,
    count: resolved.reduce((sum, l) => sum + l.qty, 0),
    totals: computeTotals(subtotal, options.vatRate, fee),
    blocked: options.catalogReady ? resolved.filter((l) => !l.orderable) : [],
  };
}
