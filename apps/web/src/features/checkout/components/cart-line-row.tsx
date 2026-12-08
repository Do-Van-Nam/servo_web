'use client';

import { formatMoney } from '@servo/contracts';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/feedback';
import { ImageSlot } from '@/components/ui/image-slot';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { dishName } from '@/lib/dish-name';
import { cn } from '@/lib/utils';
import { type ResolvedLine } from '../lib/resolve-cart';

/** One cart line: thumbnail, name + unit price, − qty ＋, line total (or "Món tạm hết" + remove). */
export function CartLineRow({
  line,
  loading,
  onQty,
}: {
  line: ResolvedLine;
  loading: boolean;
  onQty: (qty: number) => void;
}) {
  const locale = useLocale();
  const t = useTranslations('cart');
  const tc = useTranslations('common');
  const tm = useTranslations('menu');

  if (!line.dish) {
    return (
      <li className="flex items-center gap-3.5 rounded-row bg-surface-2 px-3 py-2.5">
        <Skeleton className="size-14 shrink-0 rounded-tile" />
        <div className="flex flex-1 flex-col gap-1.5">
          {loading ? (
            <>
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-1/4" />
            </>
          ) : (
            <span className="text-body-sm text-danger">{tm('unavailable')}</span>
          )}
        </div>
        {loading ? null : (
          <Button
            variant="danger"
            size="sm"
            onClick={() => {
              onQty(0);
            }}
          >
            {tc('delete')}
          </Button>
        )}
      </li>
    );
  }

  const name = dishName(line.dish, locale);
  return (
    <li
      className={cn(
        'flex flex-wrap items-center gap-3.5 rounded-row bg-surface-2 px-3 py-2.5',
        !line.orderable && 'opacity-60',
      )}
    >
      <ImageSlot
        src={line.dish.imageUrl}
        alt={name}
        placeholder={tc('photo')}
        aspect="1/1"
        sizes="56px"
        className="size-14 shrink-0 rounded-tile"
      />
      <div className="flex min-w-0 flex-1 flex-col gap-0.75">
        <div className="text-body font-semibold">{name}</div>
        <div className={cn('text-label', line.orderable ? 'text-secondary' : 'text-danger')}>
          {line.orderable ? formatMoney(line.dish.price, locale) : tm('unavailable')}
        </div>
      </div>
      {line.orderable ? (
        <>
          <QuantityStepper
            variant="square"
            value={line.qty}
            onChange={onQty}
            max={50}
            label={name}
            decreaseLabel={line.qty === 1 ? t('remove', { name }) : tc('decrease')}
            increaseLabel={tc('increase')}
          />
          <div className="min-w-24 text-right text-body font-extrabold tabular">
            {formatMoney(line.total, locale)}
          </div>
        </>
      ) : (
        <Button
          variant="danger"
          size="sm"
          onClick={() => {
            onQty(0);
          }}
        >
          {t('remove', { name })}
        </Button>
      )}
    </li>
  );
}
