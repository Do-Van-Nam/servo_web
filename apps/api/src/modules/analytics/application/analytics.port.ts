import {
  type Fulfilment,
  type OrderSource,
  type OrderStatus,
  type TableStatus,
} from '@servo/contracts';
import { type RevenueEntry, type SoldItem } from '../domain/metrics';

export interface LiveOrderRow {
  id: string;
  number: number;
  source: OrderSource;
  fulfilment: Fulfilment;
  tableName: string | null;
  itemCount: number;
  status: OrderStatus;
  createdAt: Date;
}

/** Read model for dashboards and reports (time ranges are `[from, to)`). */
export interface AnalyticsRepository {
  /** Table payments + paid web orders. */
  revenue(from: Date, to: Date): Promise<RevenueEntry[]>;
  /** Creation time of every non-cancelled order. */
  orderTimes(from: Date, to: Date): Promise<Date[]>;
  /** Item snapshots of paid orders. */
  soldItems(from: Date, to: Date): Promise<SoldItem[]>;
  tableCounts(): Promise<{ status: TableStatus; count: number }[]>;
  kitchenOrders(): Promise<{ status: OrderStatus; createdAt: Date }[]>;
  liveOrders(limit: number): Promise<LiveOrderRow[]>;
}
export const ANALYTICS_REPOSITORY = Symbol('AnalyticsRepository');
