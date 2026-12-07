import { Inject, Injectable } from '@nestjs/common';
import {
  type DashboardSummary,
  Fulfilment,
  type LiveOrders,
  orderCode,
  type RevenueByHour,
  type TableStatusBreakdown,
  TableStatus,
  type TopDishes,
} from '@servo/contracts';
import {
  RESTAURANT_SETTINGS,
  type RestaurantSettingsReader,
} from '@/modules/settings/application/settings.port';
import { average, bucketize, deltaPct, sum, topDishes } from '../domain/metrics';
import { addDays, DASHBOARD_HOURS, hourKeys, localDayStart } from '../domain/period';
import { ANALYTICS_REPOSITORY, type AnalyticsRepository } from './analytics.port';

const minutesBetween = (from: Date, to: Date) =>
  Math.max(0, Math.floor((to.getTime() - from.getTime()) / 60_000));

/** Live "Tổng quan" figures for today (restaurant local day). */
@Injectable()
export class DashboardService {
  constructor(
    @Inject(ANALYTICS_REPOSITORY) private readonly repo: AnalyticsRepository,
    @Inject(RESTAURANT_SETTINGS) private readonly settings: RestaurantSettingsReader,
  ) {}

  async summary(now: Date = new Date()): Promise<DashboardSummary> {
    const today = localDayStart(now);
    const tomorrow = addDays(today, 1);
    const yesterday = addDays(today, -1);
    const [todayRevenue, yesterdayRevenue, orders, tables, kitchen, kitchenSettings] =
      await Promise.all([
        this.repo.revenue(today, tomorrow),
        this.repo.revenue(yesterday, today),
        this.repo.orderTimes(today, tomorrow),
        this.repo.tableCounts(),
        this.repo.kitchenOrders(),
        this.settings.getKitchen(),
      ]);
    const revenueToday = sum(todayRevenue.map((r) => r.amount));
    const revenueYesterday = sum(yesterdayRevenue.map((r) => r.amount));
    const tablesTotal = sum(tables.map((t) => t.count));
    const tablesInUse = sum(
      tables.filter((t) => t.status !== TableStatus.FREE).map((t) => t.count),
    );
    const threshold = kitchenSettings.lateThresholdMinutes;
    return {
      revenueToday,
      revenueYesterday,
      revenueDeltaPct: deltaPct(revenueToday, revenueYesterday),
      ordersToday: orders.length,
      avgOrderValue: average(revenueToday, orders.length),
      tablesInUse,
      tablesTotal,
      occupancyPct: tablesTotal === 0 ? 0 : Math.round((tablesInUse / tablesTotal) * 100),
      ordersInKitchen: kitchen.length,
      lateOrders: kitchen.filter((o) => minutesBetween(o.createdAt, now) >= threshold).length,
      lateThresholdMinutes: threshold,
    };
  }

  async revenueByHour(now: Date = new Date()): Promise<RevenueByHour> {
    const today = localDayStart(now);
    const tomorrow = addDays(today, 1);
    const [revenue, orders] = await Promise.all([
      this.repo.revenue(today, tomorrow),
      this.repo.orderTimes(today, tomorrow),
    ]);
    return {
      points: bucketize(
        hourKeys(DASHBOARD_HOURS.from, DASHBOARD_HOURS.to),
        'hour',
        revenue,
        orders,
      ),
    };
  }

  async topDishes(now: Date = new Date(), limit = 5): Promise<TopDishes> {
    const today = localDayStart(now);
    return { items: topDishes(await this.repo.soldItems(today, addDays(today, 1)), limit) };
  }

  async liveOrders(now: Date = new Date(), limit = 8): Promise<LiveOrders> {
    const rows = await this.repo.liveOrders(limit);
    return {
      items: rows.map((o) => ({
        id: o.id,
        code: orderCode(o.number, o.source),
        where: o.tableName ?? (o.fulfilment === Fulfilment.DELIVERY ? 'DELIVERY' : 'PICKUP'),
        source: o.source,
        itemCount: o.itemCount,
        status: o.status,
        minutesAgo: minutesBetween(o.createdAt, now),
      })),
    };
  }

  async tables(): Promise<TableStatusBreakdown> {
    const rows = await this.repo.tableCounts();
    const counts: Record<TableStatus, number> = { FREE: 0, SERVING: 0, BILLING: 0 };
    for (const r of rows) counts[r.status] += r.count;
    return { counts, total: sum(rows.map((r) => r.count)) };
  }
}
