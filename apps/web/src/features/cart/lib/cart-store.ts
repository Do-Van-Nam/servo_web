import { z } from 'zod';

/**
 * Guest carts live in localStorage (D41): `servo:cart:web` for the website and
 * `servo:cart:qr:<token>` per table. Prices are never stored — the API recomputes totals.
 */
export const CartLineSchema = z.object({
  dishId: z.string().min(1),
  qty: z.number().int().min(1).max(50),
  notes: z.array(z.string()).max(8).default([]),
});
export type CartLine = z.infer<typeof CartLineSchema>;

const CartSchema = z.array(CartLineSchema).max(60);

export type CartScope = 'web' | `qr:${string}`;

const storageKey = (scope: CartScope) => `servo:cart:${scope}`;
const EMPTY: readonly CartLine[] = Object.freeze([]);

type Listener = () => void;
const listeners = new Map<CartScope, Set<Listener>>();
const cache = new Map<CartScope, readonly CartLine[]>();

function read(scope: CartScope): readonly CartLine[] {
  const cached = cache.get(scope);
  if (cached) return cached;
  let lines: readonly CartLine[] = EMPTY;
  try {
    const raw = window.localStorage.getItem(storageKey(scope));
    const parsed = raw ? CartSchema.safeParse(JSON.parse(raw)) : null;
    if (parsed?.success) lines = parsed.data;
  } catch {
    lines = EMPTY;
  }
  cache.set(scope, lines);
  return lines;
}

function write(scope: CartScope, lines: readonly CartLine[]): void {
  cache.set(scope, lines);
  try {
    if (lines.length === 0) window.localStorage.removeItem(storageKey(scope));
    else window.localStorage.setItem(storageKey(scope), JSON.stringify(lines));
  } catch {
    // Storage full or disabled (private mode): keep the in-memory cart for this tab.
  }
  listeners.get(scope)?.forEach((listener) => {
    listener();
  });
}

export const cartStore = {
  getSnapshot(scope: CartScope): readonly CartLine[] {
    return typeof window === 'undefined' ? EMPTY : read(scope);
  },
  getServerSnapshot(): readonly CartLine[] {
    return EMPTY;
  },
  subscribe(scope: CartScope, listener: Listener): () => void {
    const set = listeners.get(scope) ?? new Set<Listener>();
    set.add(listener);
    listeners.set(scope, set);
    const onStorage = (event: StorageEvent) => {
      if (event.key !== storageKey(scope)) return;
      cache.delete(scope);
      listener();
    };
    window.addEventListener('storage', onStorage);
    return () => {
      set.delete(listener);
      window.removeEventListener('storage', onStorage);
    };
  },
  /** Adds `delta` (may be negative) to a dish; lines reaching 0 are removed. */
  add(scope: CartScope, dishId: string, delta: number): void {
    const lines = [...read(scope)];
    const index = lines.findIndex((l) => l.dishId === dishId);
    const current = index >= 0 ? lines[index] : undefined;
    const qty = Math.min(50, (current?.qty ?? 0) + delta);
    if (qty <= 0) {
      if (index >= 0) lines.splice(index, 1);
    } else if (current) {
      lines[index] = { ...current, qty };
    } else {
      lines.push({ dishId, qty, notes: [] });
    }
    write(scope, lines);
  },
  setQty(scope: CartScope, dishId: string, qty: number): void {
    const current = read(scope).find((l) => l.dishId === dishId)?.qty ?? 0;
    cartStore.add(scope, dishId, qty - current);
  },
  setNotes(scope: CartScope, dishId: string, notes: string[]): void {
    write(
      scope,
      read(scope).map((l) => (l.dishId === dishId ? { ...l, notes } : l)),
    );
  },
  clear(scope: CartScope): void {
    write(scope, EMPTY);
  },
};
