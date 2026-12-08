'use client';

import { type Dish, formatMoney } from '@servo/contracts';
import { useLocale, useTranslations } from 'next-intl';
import { ImageSlot } from '@/components/ui/image-slot';
import { cn } from '@/lib/utils';
import { dishName, dishSubtitle } from '@/lib/dish-name';

export interface QrDishRowProps {
  dish: Dish;
  qty: number;
  onAdd: () => void;
}

/** QR menu row: thumbnail, names, price and a 48px add button showing the quantity in cart. */
export function QrDishRow({ dish, qty, onAdd }: QrDishRowProps) {
  const locale = useLocale();
  const t = useTranslations('qr');
  const tc = useTranslations('common');
  const name = dishName(dish, locale);
  const out = !dish.inStock;
  return (
    <div
      className={cn(
        'flex items-center gap-3 rounded-row bg-surface-1 px-3.5 py-3',
        out && 'opacity-60',
      )}
    >
      <ImageSlot
        src={dish.imageUrl}
        alt={name}
        placeholder={tc('photo')}
        aspect="1/1"
        sizes="64px"
        className="size-16 shrink-0 rounded-tile"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="truncate text-body font-bold">{name}</span>
        <span className="truncate text-caption text-secondary">
          {out ? t('unavailable') : dishSubtitle(dish, locale)}
        </span>
        <span className="text-body-sm font-extrabold tabular">
          {formatMoney(dish.price, locale)}
        </span>
      </div>
      <button
        type="button"
        onClick={onAdd}
        disabled={out}
        aria-label={
          out
            ? `${name} · ${t('unavailable')}`
            : `${tc('add')} ${name}${qty > 0 ? ` (${qty})` : ''}`
        }
        className={cn(
          'focus-ring grid size-12 shrink-0 place-items-center rounded-field text-section font-extrabold transition-transform duration-150 active:scale-95',
          out
            ? 'cursor-not-allowed bg-surface-2 text-tertiary opacity-55'
            : qty > 0
              ? 'bg-success-solid text-on-success tabular'
              : 'bg-accent text-on-accent hover:brightness-105',
        )}
      >
        {out ? '✕' : qty > 0 ? qty : '＋'}
      </button>
    </div>
  );
}

export function QrDishRowSkeleton() {
  return <div className="h-22 animate-skeleton rounded-row bg-surface-2" aria-hidden />;
}
