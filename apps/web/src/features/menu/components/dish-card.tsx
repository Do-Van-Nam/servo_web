'use client';

import { type Dish, formatMoney } from '@servo/contracts';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ImageSlot } from '@/components/ui/image-slot';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { useCart } from '@/core/cart';
import { cn } from '@/lib/utils';
import { dishName, dishSubtitle } from '@/lib/dish-name';

export interface DishCardProps {
  dish: Dish;
  /** Preload the image (first row above the fold). */
  priority?: boolean;
}

/** Website dish card: photo 4:3, names, price and ＋ Thêm / − n ＋ / Hết hàng (design `card`). */
export function DishCard({ dish, priority = false }: DishCardProps) {
  const locale = useLocale();
  const t = useTranslations('common');
  const cart = useCart('web');
  const qty = cart.qtyOf(dish.id);
  const name = dishName(dish, locale);

  return (
    <article
      className={cn(
        'flex flex-col overflow-hidden rounded-card bg-surface-1',
        !dish.inStock && 'opacity-60',
      )}
    >
      <ImageSlot src={dish.imageUrl} alt={name} placeholder={t('photo')} priority={priority} />
      <div className="flex flex-1 flex-col gap-3 px-4 pt-3.5 pb-4">
        <div className="flex flex-col gap-0.75">
          <h3 className="m-0 text-body-md font-bold">{name}</h3>
          <div className="text-label text-secondary">{dishSubtitle(dish, locale)}</div>
        </div>
        <div className="mt-auto flex items-center justify-between gap-2">
          <div className="text-body-md font-extrabold tabular">
            {formatMoney(dish.price, locale)}
          </div>
          {!dish.inStock ? (
            <span className="rounded-pill bg-danger-soft px-3 py-2 text-label font-bold text-danger">
              {t('soldOut')}
            </span>
          ) : qty > 0 ? (
            <QuantityStepper
              value={qty}
              onChange={(value) => {
                cart.setQty(dish.id, value);
              }}
              max={50}
              label={name}
              decreaseLabel={t('decrease')}
              increaseLabel={t('increase')}
            />
          ) : (
            <Button
              variant="accent"
              size="md"
              className="px-4 py-2.5 text-ui"
              aria-label={`${t('add')} ${name}`}
              onClick={() => {
                cart.add(dish.id);
              }}
            >
              ＋ {t('add')}
            </Button>
          )}
        </div>
      </div>
    </article>
  );
}

/** Loading placeholder with the same footprint as `DishCard`. */
export function DishCardSkeleton() {
  return (
    <div aria-hidden className="flex flex-col overflow-hidden rounded-card bg-surface-1">
      <div className="aspect-4/3 w-full animate-sw-skeleton bg-surface-2" />
      <div className="flex flex-col gap-3 px-4 pt-3.5 pb-4">
        <div className="h-5 w-3/4 animate-sw-skeleton rounded-thumb bg-surface-2" />
        <div className="h-4 w-1/2 animate-sw-skeleton rounded-thumb bg-surface-2" />
        <div className="flex items-center justify-between">
          <div className="h-5 w-20 animate-sw-skeleton rounded-thumb bg-surface-2" />
          <div className="h-10 w-24 animate-sw-skeleton rounded-pill bg-surface-2" />
        </div>
      </div>
    </div>
  );
}
