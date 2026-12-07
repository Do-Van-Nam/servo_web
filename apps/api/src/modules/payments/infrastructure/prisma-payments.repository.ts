import { Injectable } from '@nestjs/common';
import { PaymentStatus, TableStatus } from '@servo/contracts';
import { TransactionHost } from '@/core/database/prisma.service';
import { type Prisma } from '@/generated/prisma/client';
import { buildBill } from '@/modules/orders/domain/bill';
import { openTableOrdersWhere } from '@/modules/orders/infrastructure/prisma-orders.repository';
import { type NewPayment, type PaymentsRepository } from '../application/payments.port';
import { type BillableOrder, type PaymentRecord } from '../domain/payment';

const ITEM_SELECT = {
  dishId: true,
  nameVi: true,
  nameEn: true,
  unitPrice: true,
  qty: true,
} satisfies Prisma.OrderItemSelect;

const PAYMENT_INCLUDE = {
  table: { select: { name: true } },
  cashier: { select: { name: true } },
  orders: { select: { id: true, items: { select: ITEM_SELECT } } },
} satisfies Prisma.PaymentInclude;

type PaymentRow = Prisma.PaymentGetPayload<{ include: typeof PAYMENT_INCLUDE }>;

/** Lines are rebuilt from the order snapshots; the stored totals are authoritative. */
function toRecord(row: PaymentRow): PaymentRecord {
  const { lines } = buildBill(row.orders, 0);
  return {
    id: row.id,
    number: row.number,
    method: row.method,
    tableId: row.tableId,
    tableName: row.table?.name ?? null,
    cashierName: row.cashier?.name ?? null,
    subtotal: row.subtotal,
    vat: row.vat,
    total: row.total,
    createdAt: row.createdAt,
    lines,
  };
}

@Injectable()
export class PrismaPaymentsRepository implements PaymentsRepository {
  constructor(private readonly db: TransactionHost) {}

  async tableExists(tableId: string): Promise<boolean> {
    return (
      (await this.db.client.diningTable.count({ where: { id: tableId, deletedAt: null } })) > 0
    );
  }

  openOrdersOfTable(tableId: string): Promise<BillableOrder[]> {
    return this.db.client.order.findMany({
      where: openTableOrdersWhere(tableId),
      orderBy: { createdAt: 'asc' },
      select: { id: true, items: { select: ITEM_SELECT } },
    });
  }

  async create(payment: NewPayment): Promise<PaymentRecord> {
    const db = this.db.client;
    await db.payment.create({
      data: {
        id: payment.id,
        method: payment.method,
        tableId: payment.tableId,
        cashierId: payment.cashierId,
        subtotal: payment.subtotal,
        vat: payment.vat,
        total: payment.total,
      },
    });
    await db.order.updateMany({
      where: { id: { in: payment.orderIds } },
      data: {
        paymentId: payment.id,
        paymentStatus: PaymentStatus.PAID,
        paymentMethod: payment.method,
      },
    });
    await db.diningTable.update({
      where: { id: payment.tableId },
      data: { status: TableStatus.FREE },
    });
    const row = await db.payment.findUniqueOrThrow({
      where: { id: payment.id },
      include: PAYMENT_INCLUDE,
    });
    return toRecord(row);
  }

  async findById(id: string): Promise<PaymentRecord | null> {
    const row = await this.db.client.payment.findUnique({
      where: { id },
      include: PAYMENT_INCLUDE,
    });
    return row ? toRecord(row) : null;
  }
}
