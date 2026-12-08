import { type Dish } from '@servo/contracts';
import { type ReactNode } from 'react';
import { DishCard, DishCardSkeleton } from './dish-card';

/** `repeat(auto-fill, minmax(240px, 1fr))` grid of dish cards (home + menu). */
export function DishGrid({ dishes, empty }: { dishes: readonly Dish[]; empty?: ReactNode }) {
  if (dishes.length === 0) return <>{empty}</>;
  return (
    <div className="grid gap-3.5 grid-fill-60">
      {dishes.map((dish, i) => (
        <DishCard key={dish.id} dish={dish} priority={i < 4} />
      ))}
    </div>
  );
}

export function DishGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid gap-3.5 grid-fill-60" aria-hidden>
      {Array.from({ length: count }, (_, i) => (
        <DishCardSkeleton key={i} />
      ))}
    </div>
  );
}
