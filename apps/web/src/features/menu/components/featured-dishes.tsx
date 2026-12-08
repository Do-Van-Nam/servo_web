'use client';

import { type Dish } from '@servo/contracts';
import { DishGrid } from './dish-grid';

/** Home "Món nổi bật": up to 4 featured dishes with live cart controls. */
export function FeaturedDishes({ dishes }: { dishes: readonly Dish[] }) {
  return <DishGrid dishes={dishes.slice(0, 4)} />;
}
