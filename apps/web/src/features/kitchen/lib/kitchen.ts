import { type OrderStatus } from '@servo/contracts';

export const KITCHEN_COLUMNS = ['PENDING', 'COOKING', 'READY'] as const;
export type KitchenColumn = (typeof KITCHEN_COLUMNS)[number];

export interface KitchenTicketLike {
  id: string;
  status: OrderStatus;
  createdAt: string;
}

/** Whole minutes since the order was placed (never negative). */
export function waitedMinutes(order: Pick<KitchenTicketLike, 'createdAt'>, now: Date): number {
  return Math.max(0, Math.floor((now.getTime() - new Date(order.createdAt).getTime()) / 60_000));
}

/** Late = still pending / cooking after the configured threshold. Ready orders are never late. */
export function isLate(order: KitchenTicketLike, now: Date, thresholdMinutes: number): boolean {
  return order.status !== 'READY' && waitedMinutes(order, now) >= thresholdMinutes;
}

/** Splits active orders into the three columns, oldest first ("chờ lâu nhất lên đầu"). */
export function groupByColumn<T extends KitchenTicketLike>(
  orders: readonly T[],
): Record<KitchenColumn, T[]> {
  const groups: Record<KitchenColumn, T[]> = { PENDING: [], COOKING: [], READY: [] };
  for (const order of orders) {
    if ((KITCHEN_COLUMNS as readonly string[]).includes(order.status)) {
      groups[order.status as KitchenColumn].push(order);
    }
  }
  for (const column of KITCHEN_COLUMNS) {
    groups[column].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }
  return groups;
}

/** Status after a kitchen action (used for optimistic updates). */
export function nextStatus(action: 'accept' | 'complete'): KitchenColumn {
  return action === 'accept' ? 'COOKING' : 'READY';
}
