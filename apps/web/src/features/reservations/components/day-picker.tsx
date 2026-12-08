'use client';

import { useLocale, useTranslations } from 'next-intl';
import { cn } from '@/lib/utils';
import { type BookingDay } from '../lib/upcoming-days';

/** 7-day row: "Hôm nay / T3…" over "8/12" (en: "Tue" over "12/8"). */
export function DayPicker({
  days,
  value,
  onChange,
  label,
}: {
  days: readonly BookingDay[];
  value: string;
  onChange: (iso: string) => void;
  label: string;
}) {
  const t = useTranslations('book');
  const locale = useLocale();
  return (
    <div role="group" aria-label={label} className="grid gap-2 grid-fill-19">
      {days.map((day, i) => {
        const selected = day.iso === value;
        const date = locale === 'vi' ? `${day.day}/${day.month}` : `${day.month}/${day.day}`;
        return (
          <button
            key={day.iso}
            type="button"
            aria-pressed={selected}
            onClick={() => {
              onChange(day.iso);
            }}
            className={cn(
              'focus-ring flex flex-col items-center gap-1 rounded-row border-[1.5px] px-1.5 py-3 transition-colors duration-150',
              selected
                ? 'border-accent-strong bg-accent text-on-accent'
                : 'border-transparent bg-surface-2 text-primary hover:bg-surface-3',
            )}
          >
            <span className="text-caption font-semibold opacity-80">
              {i === 0 ? t('today') : t('weekday', { day: String(day.weekday) })}
            </span>
            <span className="text-body-md font-extrabold tabular">{date}</span>
          </button>
        );
      })}
    </div>
  );
}
