'use client';

import { useMenuDishes, usePublicOrdersPlaceWebOrder } from '@servo/api-client';
import { type Dish } from '@servo/contracts';
import { useMemo } from 'react';

/**
 * The whole menu (one page; the API caps `limit` at 100) — prices for the cart preview.
 * `initialDishes` comes from the server render; when it is missing (API down at build/ISR
 * time) the catalog loads client-side and cart lines show skeletons meanwhile.
 */
export function useDishCatalog(initialDishes: readonly Dish[] | null) {
  const query = useMenuDishes(
    { limit: 100 },
    {
      query: {
        staleTime: 30_000,
        ...(initialDishes ? { initialData: { items: [...initialDishes], nextCursor: null } } : {}),
      },
    },
  );
  const byId = useMemo(
    () => new Map<string, Dish>((query.data?.items ?? []).map((d) => [d.id, d])),
    [query.data],
  );
  return { ...query, byId };
}

export const usePlaceWebOrder = () => usePublicOrdersPlaceWebOrder();
