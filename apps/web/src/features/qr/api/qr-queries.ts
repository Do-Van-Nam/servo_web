'use client';

import {
  useMenuDishes,
  useQrCallStaff,
  useQrPlaceOrder,
  useQrRequestBill,
  useQrSession,
} from '@servo/api-client';
import { type Dish, type QrSession } from '@servo/contracts';
import { useMemo } from 'react';

/** Live table session (rounds + running bill). The server page passes the first snapshot. */
export function useTableSession(token: string, initial: QrSession) {
  const query = useQrSession(token, {
    query: { initialData: initial, staleTime: 10_000, refetchOnWindowFocus: true },
  });
  return { ...query, session: query.data };
}

/** Whole menu for the table (one page of up to 100 dishes), seeded from the server render. */
export function useQrMenu(initialDishes: readonly Dish[]) {
  const query = useMenuDishes(
    { limit: 100 },
    { query: { staleTime: 60_000, initialData: { items: [...initialDishes], nextCursor: null } } },
  );
  const dishes: readonly Dish[] = query.data.items;
  const byId = useMemo(() => new Map(dishes.map((d) => [d.id, d])), [dishes]);
  return { ...query, dishes, byId };
}

export const usePlaceQrOrder = () => useQrPlaceOrder();
export const useCallStaff = () => useQrCallStaff();
export const useRequestBill = () => useQrRequestBill();
