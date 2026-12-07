import { type ReportRange } from '@servo/contracts';

/**
 * Bucketing happens in TypeScript with a fixed UTC+7 offset (Asia/Ho_Chi_Minh has no DST),
 * so the same code runs against any database timezone and is unit-testable.
 */
export const RESTAURANT_OFFSET_MS = 7 * 3_600_000;
const DAY_MS = 86_400_000;

/** `YYYY-MM-DD` of the restaurant-local day containing `d`. */
export const localDateKey = (d: Date): string =>
  new Date(d.getTime() + RESTAURANT_OFFSET_MS).toISOString().slice(0, 10);

/** Restaurant-local hour (0–23). */
export const localHour = (d: Date): number =>
  new Date(d.getTime() + RESTAURANT_OFFSET_MS).getUTCHours();

/** Instant of local midnight of the day containing `d`. */
export const localDayStart = (d: Date): Date => {
  const shifted = d.getTime() + RESTAURANT_OFFSET_MS;
  return new Date(shifted - (shifted % DAY_MS) - RESTAURANT_OFFSET_MS);
};

export const addDays = (d: Date, days: number): Date => new Date(d.getTime() + days * DAY_MS);

export interface Period {
  from: Date;
  /** Exclusive. */
  to: Date;
  prevFrom: Date;
  prevTo: Date;
  bucket: 'hour' | 'day';
  keys: string[];
}

/** Opening-hours window shown for "today" in reports (10h–21h) and on the dashboard (11h–18h). */
export const REPORT_HOURS = { from: 10, to: 21 } as const;
export const DASHBOARD_HOURS = { from: 11, to: 18 } as const;

export const hourKeys = (from: number, to: number): string[] =>
  Array.from({ length: to - from + 1 }, (_, i) => String(from + i));

/** today → whole local day vs yesterday; 7d / 30d → last N local days vs the N days before. */
export function periodFor(range: ReportRange, now: Date): Period {
  const today = localDayStart(now);
  const tomorrow = addDays(today, 1);
  if (range === 'today') {
    return {
      from: today,
      to: tomorrow,
      prevFrom: addDays(today, -1),
      prevTo: today,
      bucket: 'hour',
      keys: hourKeys(REPORT_HOURS.from, REPORT_HOURS.to),
    };
  }
  const days = range === '7d' ? 7 : 30;
  const from = addDays(tomorrow, -days);
  return {
    from,
    to: tomorrow,
    prevFrom: addDays(from, -days),
    prevTo: from,
    bucket: 'day',
    keys: Array.from({ length: days }, (_, i) => localDateKey(addDays(from, i))),
  };
}
