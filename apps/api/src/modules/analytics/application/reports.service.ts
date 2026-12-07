import { Inject, Injectable } from '@nestjs/common';
import { type Report, type ReportRange } from '@servo/contracts';
import {
  average,
  bucketize,
  byCategory,
  byPaymentMethod,
  csvRow,
  deltaPct,
  sum,
  topDishes,
} from '../domain/metrics';
import { periodFor } from '../domain/period';
import { ANALYTICS_REPOSITORY, type AnalyticsRepository } from './analytics.port';

const TOP_DISHES = 10;
/** Byte-order mark so Excel opens the UTF-8 CSV with Vietnamese characters intact. */
const UTF8_BOM = String.fromCharCode(0xfeff);

/** "Báo cáo": revenue, orders and averages vs the previous equal period, plus breakdowns. */
@Injectable()
export class ReportsService {
  constructor(@Inject(ANALYTICS_REPOSITORY) private readonly repo: AnalyticsRepository) {}

  async report(range: ReportRange, now: Date = new Date()): Promise<Report> {
    const p = periodFor(range, now);
    const [revenue, prevRevenue, orders, prevOrders, items] = await Promise.all([
      this.repo.revenue(p.from, p.to),
      this.repo.revenue(p.prevFrom, p.prevTo),
      this.repo.orderTimes(p.from, p.to),
      this.repo.orderTimes(p.prevFrom, p.prevTo),
      this.repo.soldItems(p.from, p.to),
    ]);
    const total = sum(revenue.map((r) => r.amount));
    const prevTotal = sum(prevRevenue.map((r) => r.amount));
    const avg = average(total, orders.length);
    const prevAvg = average(prevTotal, prevOrders.length);
    return {
      range,
      from: p.from.toISOString(),
      to: p.to.toISOString(),
      bucket: p.bucket,
      revenue: total,
      revenueDeltaPct: deltaPct(total, prevTotal),
      orders: orders.length,
      ordersDeltaPct: deltaPct(orders.length, prevOrders.length),
      avgOrderValue: avg,
      avgOrderValueDeltaPct: deltaPct(avg, prevAvg),
      series: bucketize(p.keys, p.bucket, revenue, orders),
      byCategory: byCategory(items),
      byPaymentMethod: byPaymentMethod(revenue),
      topDishes: topDishes(items, TOP_DISHES),
    };
  }

  /** UTF-8 CSV with BOM (opens correctly in Excel), one section per table. */
  async csv(range: ReportRange, now: Date = new Date()): Promise<string> {
    const r = await this.report(range, now);
    const lines = [
      csvRow(['range', 'from', 'to', 'revenue', 'orders', 'avg_order_value']),
      csvRow([r.range, r.from, r.to, r.revenue, r.orders, r.avgOrderValue]),
      '',
      csvRow([r.bucket, 'revenue', 'orders']),
      ...r.series.map((s) => csvRow([s.key, s.revenue, s.orders])),
      '',
      csvRow(['category_vi', 'category_en', 'revenue', 'pct']),
      ...r.byCategory.map((c) => csvRow([c.nameVi, c.nameEn, c.revenue, c.pct])),
      '',
      csvRow(['payment_method', 'revenue', 'pct']),
      ...r.byPaymentMethod.map((m) => csvRow([m.method, m.revenue, m.pct])),
      '',
      csvRow(['dish_vi', 'dish_en', 'sold', 'revenue']),
      ...r.topDishes.map((d) => csvRow([d.nameVi, d.nameEn, d.sold, d.revenue])),
    ];
    return `${UTF8_BOM}${lines.join('\r\n')}\r\n`;
  }
}
