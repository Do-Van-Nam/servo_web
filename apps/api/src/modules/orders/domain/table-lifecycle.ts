import { TableStatus } from '@servo/contracts';

export type TableEvent = 'order_placed' | 'bill_requested' | 'paid';

/**
 * FREE → SERVING (first order) → BILLING (bill requested) → FREE (paid).
 * Ordering more while BILLING keeps the table in BILLING; requesting a bill on a FREE table is a no-op.
 */
export function nextTableStatus(current: TableStatus, event: TableEvent): TableStatus {
  switch (event) {
    case 'order_placed':
      return current === TableStatus.FREE ? TableStatus.SERVING : current;
    case 'bill_requested':
      return current === TableStatus.FREE ? TableStatus.FREE : TableStatus.BILLING;
    case 'paid':
      return TableStatus.FREE;
  }
}
