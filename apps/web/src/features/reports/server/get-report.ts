import 'server-only';

import { getAnalyticsReportUrl, type ReportDtoOutput } from '@servo/api-client';
import { type ReportRange, ReportRangeSchema } from '@servo/contracts';
import { serverFetch } from '@/core/http/server';

/** Parses `?range=` (falls back to 7 days like the API). */
export function parseRange(value: string | string[] | undefined): ReportRange {
  const parsed = ReportRangeSchema.safeParse(Array.isArray(value) ? value[0] : value);
  return parsed.success ? parsed.data : '7d';
}

/** Initial report for SSR. */
export function getReport(range: ReportRange): Promise<ReportDtoOutput> {
  return serverFetch<ReportDtoOutput>(getAnalyticsReportUrl({ range }));
}
