/** Restaurant timezone (UTC+7, no DST — D60). */
export const RESTAURANT_TIME_ZONE = 'Asia/Ho_Chi_Minh';

export interface BookingDay {
  /** `YYYY-MM-DD` in the restaurant timezone. */
  iso: string;
  /** 0 = Sunday … 6 = Saturday. */
  weekday: number;
  day: number;
  month: number;
}

const DAY_MS = 86_400_000;

function ymdInZone(date: Date): { y: number; m: number; d: number } {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: RESTAURANT_TIME_ZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(date);
  const get = (type: string) => Number(parts.find((p) => p.type === type)?.value);
  return { y: get('year'), m: get('month'), d: get('day') };
}

/** `count` consecutive calendar days starting today (restaurant timezone), for the date picker. */
export function upcomingDays(now: Date, count = 7): BookingDay[] {
  const { y, m, d } = ymdInZone(now);
  const start = Date.UTC(y, m - 1, d);
  return Array.from({ length: count }, (_, i) => {
    const date = new Date(start + i * DAY_MS);
    return {
      iso: date.toISOString().slice(0, 10),
      weekday: date.getUTCDay(),
      day: date.getUTCDate(),
      month: date.getUTCMonth() + 1,
    };
  });
}
