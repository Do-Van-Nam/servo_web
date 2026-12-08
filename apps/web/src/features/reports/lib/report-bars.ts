import { type BarDatum } from '@/components/ui/charts';

export interface SeriesPoint {
  key: string;
  revenue: number;
}

/**
 * Report series → bars. Hour buckets are labelled `10h`…; day buckets with the weekday (7 days)
 * or `d/m` (vi) / `m/d` (en) on every 5th bar (30 days), like the design.
 */
export function seriesBars(
  points: readonly SeriesPoint[],
  bucket: 'hour' | 'day',
  locale: string,
): BarDatum[] {
  const sparse = points.length > 10;
  return points.map((p, i) => {
    let label: string;
    if (bucket === 'hour') {
      label = `${p.key}h`;
    } else {
      const [y, m, d] = p.key.split('-').map(Number);
      const date = new Date(Date.UTC(y ?? 1970, (m ?? 1) - 1, d ?? 1));
      if (sparse) {
        label = i % 5 === 4 ? (locale === 'en' ? `${m}/${d}` : `${d}/${m}`) : '';
      } else {
        label = date.toLocaleDateString(locale === 'en' ? 'en-US' : 'vi-VN', {
          weekday: 'short',
          timeZone: 'UTC',
        });
      }
    }
    return { key: p.key, label, value: p.revenue };
  });
}

/** Width (%) of a share bar relative to the largest share, as in the design (`pct / max`). */
export function relativeWidth(pct: number, max: number): number {
  return max > 0 ? (pct / max) * 100 : 0;
}
