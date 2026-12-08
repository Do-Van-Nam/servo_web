interface Line {
  dishId: string;
  qty: number;
}

interface Priced {
  price: number;
}

/** Subtotal of cart lines whose dish is known (unknown dishes count 0 until loaded). */
export function cartSubtotal(lines: readonly Line[], byId: ReadonlyMap<string, Priced>): number {
  return lines.reduce((sum, line) => sum + (byId.get(line.dishId)?.price ?? 0) * line.qty, 0);
}

/** Total number of items in the cart. */
export const cartCount = (lines: readonly Line[]): number =>
  lines.reduce((sum, line) => sum + line.qty, 0);

/** Index of records by id. */
export function indexById<T extends { id: string }>(items: readonly T[]): Map<string, T> {
  return new Map(items.map((item) => [item.id, item]));
}
