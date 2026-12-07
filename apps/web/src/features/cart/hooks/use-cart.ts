'use client';

import { useCallback, useMemo, useSyncExternalStore } from 'react';
import { type CartLine, type CartScope, cartStore } from '../lib/cart-store';

export interface UseCart {
  lines: readonly CartLine[];
  count: number;
  qtyOf: (dishId: string) => number;
  add: (dishId: string, delta?: number) => void;
  setQty: (dishId: string, qty: number) => void;
  setNotes: (dishId: string, notes: string[]) => void;
  clear: () => void;
}

/** Reactive cart bound to a scope (`'web'` or `` `qr:${token}` ``), synced across tabs. */
export function useCart(scope: CartScope = 'web'): UseCart {
  const subscribe = useCallback(
    (listener: () => void) => cartStore.subscribe(scope, listener),
    [scope],
  );
  const lines = useSyncExternalStore(
    subscribe,
    () => cartStore.getSnapshot(scope),
    () => cartStore.getServerSnapshot(),
  );
  return useMemo(
    () => ({
      lines,
      count: lines.reduce((sum, l) => sum + l.qty, 0),
      qtyOf: (dishId: string) => lines.find((l) => l.dishId === dishId)?.qty ?? 0,
      add: (dishId: string, delta = 1) => {
        cartStore.add(scope, dishId, delta);
      },
      setQty: (dishId: string, qty: number) => {
        cartStore.setQty(scope, dishId, qty);
      },
      setNotes: (dishId: string, notes: string[]) => {
        cartStore.setNotes(scope, dishId, notes);
      },
      clear: () => {
        cartStore.clear(scope);
      },
    }),
    [lines, scope],
  );
}
