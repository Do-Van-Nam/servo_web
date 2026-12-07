import {
  type Fulfilment,
  type OrderSource,
  type OrderStatus,
  type Paginated,
  type PaymentMethod,
  type TableStatus,
  type Zone,
} from '@servo/contracts';
import { type CursorPayload } from '@/core/pagination/cursor';
import { type OrderRecord } from '../domain/order';
import { type OrderTimestampField } from '../domain/order-status';
import { type DishSnapshotSource, type PricedOrder } from '../domain/pricing';

export interface TableRef {
  id: string;
  name: string;
  zone: Zone;
  seats: number;
  status: TableStatus;
  updatedAt: Date;
}

export interface NewOrder {
  id: string;
  source: OrderSource;
  fulfilment: Fulfilment;
  tableId: string | null;
  waiterId: string | null;
  customerId: string | null;
  customerName: string | null;
  customerPhone: string | null;
  customerEmail: string | null;
  deliveryAddress: string | null;
  paymentMethod: PaymentMethod | null;
  trackingTokenHash: string | null;
  priced: PricedOrder;
  itemIds: string[];
}

export interface OrderListFilter {
  statuses?: readonly OrderStatus[];
  source?: OrderSource;
  tableId?: string;
  customerId?: string;
  cursor?: CursorPayload;
  limit: number;
}

export interface OrdersRepository {
  findDishes(ids: readonly string[]): Promise<DishSnapshotSource[]>;
  create(order: NewOrder): Promise<OrderRecord>;
  findById(id: string): Promise<OrderRecord | null>;
  findByNumber(
    number: number,
  ): Promise<(OrderRecord & { trackingTokenHash: string | null }) | null>;
  findByNumbers(
    numbers: readonly number[],
  ): Promise<(OrderRecord & { trackingTokenHash: string | null })[]>;
  list(filter: OrderListFilter): Promise<Paginated<OrderRecord>>;
  updateStatus(
    id: string,
    status: OrderStatus,
    stamp: OrderTimestampField,
    at: Date,
  ): Promise<OrderRecord>;
  /** Unpaid, non-cancelled dine-in orders of a table = the current "session" / rounds. */
  findOpenTableOrders(tableId: string): Promise<OrderRecord[]>;
  /** PENDING / COOKING orders placed before `before`. */
  findKitchenOrdersBefore(before: Date): Promise<OrderRecord[]>;
  findTable(id: string): Promise<TableRef | null>;
  setTableStatus(id: string, status: TableStatus): Promise<TableRef>;
}
export const ORDERS_REPOSITORY = Symbol('OrdersRepository');

/** Dedupe for one-off notifications (e.g. "order late" once per order). */
export interface LateOrderLedger {
  /** True the first time it is called for `orderId`, false afterwards. */
  markOnce(orderId: string): Promise<boolean>;
}
export const LATE_ORDER_LEDGER = Symbol('LateOrderLedger');
