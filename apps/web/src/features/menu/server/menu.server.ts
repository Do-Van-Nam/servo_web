import 'server-only';

import { type Category, type Dish, type Paginated } from '@servo/contracts';
import { serverFetch } from '@/core/http/server';

/** Menu data changes rarely: cached in the Next data cache and tagged `menu`. */
const MENU_CACHE = { revalidate: 60, tags: ['menu'] };

export function getCategories(): Promise<Category[]> {
  return serverFetch<Category[]>('/categories', { withCookies: false, next: MENU_CACHE });
}

export interface DishFilter {
  featured?: boolean;
  limit?: number;
}

/** First page of dishes (the menu fits in one page of up to 100 items). */
export async function getDishes(filter: DishFilter = {}): Promise<Dish[]> {
  const params = new URLSearchParams({ limit: String(filter.limit ?? 100) });
  if (filter.featured !== undefined) params.set('featured', String(filter.featured));
  const page = await serverFetch<Paginated<Dish>>(`/dishes?${params.toString()}`, {
    withCookies: false,
    next: MENU_CACHE,
  });
  return page.items;
}
