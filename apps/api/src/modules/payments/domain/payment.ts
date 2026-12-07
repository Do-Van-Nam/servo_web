import { type BillLine, ErrorCode, type PaymentMethod } from '@servo/contracts';
import { DomainError } from '@/core/errors/app-error';
import { buildBill, type BillSummary } from '@/modules/orders/domain/bill';

export interface BillableOrder {
  id: string;
  items: { dishId: string; nameVi: string; nameEn: string; unitPrice: number; qty: number }[];
}

export interface PaymentRecord {
  id: string;
  number: number;
  method: PaymentMethod;
  tableId: string | null;
  tableName: string | null;
  cashierName: string | null;
  subtotal: number;
  vat: number;
  total: number;
  createdAt: Date;
  lines: BillLine[];
}

/** Settles every open order of a table at once; an empty table cannot be billed. */
export function settleTable(orders: readonly BillableOrder[], vatRate: number): BillSummary {
  if (orders.length === 0) {
    throw new DomainError(ErrorCode.TABLE_NOTHING_TO_BILL, 'Nothing to bill on this table');
  }
  return buildBill(orders, vatRate);
}
