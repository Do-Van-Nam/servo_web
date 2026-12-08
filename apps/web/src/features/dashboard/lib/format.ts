import { type BarDatum } from '@/components/ui/charts';

/** `+12%` / `-4%` (design `pctFmt`). */
export function formatPct(pct: number): string {
  return `${pct >= 0 ? '+' : ''}${pct}%`;
}

/** Revenue in millions with one decimal (`1,2` vi / `1.2` en) — chart value labels. */
export function formatMillions(amount: number, locale: string): string {
  return (amount / 1_000_000).toLocaleString(locale === 'en' ? 'en-US' : 'vi-VN', {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });
}

/** Hourly revenue points (`key` = hour) → chart bars labelled `11h`… with million values on top. */
export function hourBars(
  points: readonly { key: string; revenue: number }[],
  locale: string,
): BarDatum[] {
  return points.map((p) => ({
    key: p.key,
    label: `${p.key}h`,
    value: p.revenue,
    valueLabel: formatMillions(p.revenue, locale),
  }));
}
