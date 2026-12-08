'use client';

import { useTranslations } from 'next-intl';
import { Skeleton } from '@/components/ui/feedback';
import { cn } from '@/lib/utils';

export interface SlotOption {
  time: string;
  available: boolean;
}

export interface SlotPickerProps {
  slots: readonly SlotOption[];
  value: string | null;
  onChange: (time: string) => void;
  /** Called when a fully booked slot is picked (design: toast "Khung giờ đã kín bàn"). */
  onFull: (time: string) => void;
  loading?: boolean;
  label: string;
}

/** Time slot pills; full slots are struck through and cannot be selected. */
export function SlotPicker({ slots, value, onChange, onFull, loading, label }: SlotPickerProps) {
  const t = useTranslations('book');
  if (loading) {
    return (
      <div className="grid gap-2 grid-fill-21" aria-busy="true" aria-label={t('loadingSlots')}>
        {Array.from({ length: 12 }, (_, i) => (
          <Skeleton key={i} className="h-12 rounded-pill" />
        ))}
      </div>
    );
  }
  if (slots.length === 0) {
    return <p className="m-0 text-body-sm text-secondary">{t('noSlots')}</p>;
  }
  return (
    <div role="group" aria-label={label} className="grid gap-2 grid-fill-21">
      {slots.map((slot) => {
        const selected = slot.time === value;
        const full = !slot.available;
        return (
          <button
            key={slot.time}
            type="button"
            aria-pressed={selected}
            aria-disabled={full || undefined}
            aria-label={full ? t('slotFullLabel', { time: slot.time }) : slot.time}
            onClick={() => {
              if (full) onFull(slot.time);
              else onChange(slot.time);
            }}
            className={cn(
              'focus-ring rounded-pill border-[1.5px] px-1.5 py-3 text-body-sm font-bold tabular transition-colors duration-150',
              selected
                ? 'border-accent-strong bg-accent text-on-accent'
                : 'border-surface-3 bg-transparent text-primary hover:bg-surface-2',
              full && 'cursor-not-allowed text-tertiary line-through hover:bg-transparent',
            )}
          >
            {slot.time}
          </button>
        );
      })}
    </div>
  );
}
