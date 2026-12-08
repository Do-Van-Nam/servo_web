import { describe, expect, it } from 'vitest';
import { upcomingDays } from './upcoming-days';

describe('upcomingDays', () => {
  it('starts at today in Asia/Ho_Chi_Minh even when UTC is still yesterday', () => {
    // 2026-12-07 18:30 UTC = 2026-12-08 01:30 in Vietnam.
    const days = upcomingDays(new Date('2026-12-07T18:30:00Z'), 3);
    expect(days.map((d) => d.iso)).toEqual(['2026-12-08', '2026-12-09', '2026-12-10']);
    expect(days[0]).toMatchObject({ weekday: 2, day: 8, month: 12 });
  });

  it('crosses month and year boundaries', () => {
    const days = upcomingDays(new Date('2026-12-30T03:00:00Z'), 4);
    expect(days.map((d) => d.iso)).toEqual([
      '2026-12-30',
      '2026-12-31',
      '2027-01-01',
      '2027-01-02',
    ]);
  });

  it('returns 7 days by default', () => {
    expect(upcomingDays(new Date())).toHaveLength(7);
  });
});
