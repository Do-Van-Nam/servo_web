'use client';

import { useMenuDishes } from '@servo/api-client';
import { type Dish } from '@servo/contracts';
import { useMemo } from 'react';

/** Query params for "the whole menu" (one page, the API caps `limit` at 100). */
export const MENU_CATALOG_PARAMS = { limit: 100 } as const;

/**
 * Client-side dish catalog keyed by id (prices + names for cart lines). Server-rendered
 * pages pass their dishes as `initialData` so no request is made on first paint.
 */
export function useMenuCatalog(initialDishes?: readonly Dish[]) {
  const query = useMenuDishes(MENU_CATALOG_PARAMS, {
    query: {
      staleTime: 60_000,
      ...(initialDishes ? { initialData: { items: [...initialDishes], nextCursor: null } } : {}),
    },
  });
  const byId = useMemo(() => {
    const map = new Map<string, Dish>();
    for (const dish of query.data?.items ?? []) map.set(dish.id, dish);
    return map;
  }, [query.data]);
  return { ...query, dishes: query.data?.items ?? [], byId };
}
