import 'server-only';

import {
  type DashboardSummaryDtoOutput,
  getAnalyticsLiveOrdersUrl,
  getAnalyticsRevenueByHourUrl,
  getAnalyticsSummaryUrl,
  getAnalyticsTablesUrl,
  getAnalyticsTopDishesUrl,
  type LiveOrdersDtoOutput,
  type RevenueByHourDtoOutput,
  type TableStatusBreakdownDtoOutput,
  type TopDishesDtoOutput,
} from '@servo/api-client';
import { serverFetch } from '@/core/http/server';
import type { DashboardData } from '../lib/types';

/** Initial dashboard data for SSR (forwarding the manager's cookies). Fetched in parallel. */
export async function getDashboard(): Promise<DashboardData> {
  const [summary, revenueByHour, liveOrders, tables, topDishes] = await Promise.all([
    serverFetch<DashboardSummaryDtoOutput>(getAnalyticsSummaryUrl()),
    serverFetch<RevenueByHourDtoOutput>(getAnalyticsRevenueByHourUrl()),
    serverFetch<LiveOrdersDtoOutput>(getAnalyticsLiveOrdersUrl()),
    serverFetch<TableStatusBreakdownDtoOutput>(getAnalyticsTablesUrl()),
    serverFetch<TopDishesDtoOutput>(getAnalyticsTopDishesUrl()),
  ]);
  return { summary, revenueByHour, liveOrders, tables, topDishes };
}
