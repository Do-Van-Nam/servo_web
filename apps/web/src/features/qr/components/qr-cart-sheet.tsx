'use client';

import { type Dish, formatMoney, ORDER_NOTE_PRESETS } from '@servo/contracts';
import { useLocale, useTranslations } from 'next-intl';
import { Button } from '@/components/ui/button';
import { ChoiceChips } from '@/components/ui/choice-chips';
import { Sheet, SheetContent, SheetDescription, SheetTitle } from '@/components/ui/dialog';
import { QuantityStepper } from '@/components/ui/quantity-stepper';
import { type CartLine } from '@/core/cart';
import { dishName } from '@/lib/dish-name';
import { noteKeys, notesFromKeys } from '../lib/note-presets';

export interface QrCartSheetProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  lines: readonly CartLine[];
  byId: ReadonlyMap<string, Dish>;
  subtotal: number;
  sending: boolean;
  onQty: (dishId: string, qty: number) => void;
  onNotes: (dishId: string, notes: string[]) => void;
  onSend: () => void;
}

/** QR cart bottom sheet: per-line quantity + quick kitchen notes, subtotal, send to kitchen. */
export function QrCartSheet({
  open,
  onOpenChange,
  lines,
  byId,
  subtotal,
  sending,
  onQty,
  onNotes,
  onSend,
}: QrCartSheetProps) {
  const locale = useLocale();
  const t = useTranslations('qr');
  const tc = useTranslations('common');
  const noteOptions = ORDER_NOTE_PRESETS.map((p) => ({ value: p.key, label: p[locale] }));
  const sendable = lines.some((l) => byId.get(l.dishId)?.inStock);

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent aria-describedby={undefined}>
        <div className="flex items-baseline justify-between gap-3">
          <SheetTitle className="m-0 text-sheet font-extrabold">{t('cart')}</SheetTitle>
          <SheetDescription className="m-0 text-label text-secondary">
            {tc('items', { count: lines.reduce((s, l) => s + l.qty, 0) })}
          </SheetDescription>
        </div>
        <ul className="m-0 flex list-none flex-col gap-4 p-0">
          {lines.map((line) => {
            const dish = byId.get(line.dishId);
            const name = dish ? dishName(dish, locale) : '…';
            const available = dish?.inStock ?? false;
            return (
              <li
                key={line.dishId}
                className="flex flex-col gap-2.5 border-b border-subtle pb-4 last:border-0"
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex min-w-0 flex-col">
                    <span className="truncate text-body font-bold">{name}</span>
                    <span className="text-label text-secondary tabular">
                      {available && dish
                        ? formatMoney(dish.price * line.qty, locale)
                        : t('unavailable')}
                    </span>
                  </div>
                  <QuantityStepper
                    variant="sheet"
                    value={line.qty}
                    onChange={(qty) => {
                      onQty(line.dishId, qty);
                    }}
                    max={50}
                    label={`${tc('quantity')} ${name}`}
                    decreaseLabel={tc('decrease')}
                    increaseLabel={tc('increase')}
                  />
                </div>
                {available ? (
                  <ChoiceChips
                    multiple
                    tone="note"
                    size="sm"
                    label={`${t('quickNotes')} · ${name}`}
                    options={noteOptions}
                    value={noteKeys(line.notes)}
                    onValueChange={(keys) => {
                      onNotes(line.dishId, notesFromKeys(keys));
                    }}
                  />
                ) : null}
              </li>
            );
          })}
        </ul>
        <div className="flex items-center justify-between gap-3 pt-1">
          <span className="text-body text-secondary">{t('subtotal')}</span>
          <span className="text-h4 font-extrabold tabular">{formatMoney(subtotal, locale)}</span>
        </div>
        <Button size="block" onClick={onSend} loading={sending} disabled={!sendable || sending}>
          {sending ? t('sending') : t('send')}
        </Button>
      </SheetContent>
    </Sheet>
  );
}
