import { Injectable } from '@nestjs/common';
import {
  OrderSource,
  OrderStatus,
  type Paginated,
  PaymentStatus,
  type TableStatus,
} from '@servo/contracts';
import { TransactionHost } from '@/core/database/prisma.service';
import { paginate } from '@/core/pagination/cursor';
import { type Prisma } from '@/generated/prisma/client';
import {
  type NewOrder,
  type OrderListFilter,
  type OrdersRepository,
  type TableRef,
} from '../application/orders.port';
import { type OrderRecord } from '../domain/order';
import { type OrderTimestampField } from '../domain/order-status';
import { type DishSnapshotSource } from '../domain/pricing';

export const ORDER_INCLUDE = {
  items: { orderBy: { createdAt: 'asc' } },
  table: { select: { name: true } },
  waiter: { select: { name: true } },
} satisfies Prisma.OrderInclude;

export type OrderRow = Prisma.OrderGetPayload<{ include: typeof ORDER_INCLUDE }>;

export function toOrderRecord(row: OrderRow): OrderRecord & { trackingTokenHash: string | null } {
  return {
    id: row.id,
    number: row.number,
    source: row.source,
    fulfilment: row.fulfilment,
    status: row.status,
    tableId: row.tableId,
    tableName: row.table?.name ?? null,
    waiterId: row.waiterId,
    waiterName: row.waiter?.name ?? null,
    customerId: row.customerId,
    customerName: row.customerName,
    customerPhone: row.customerPhone,
    customerEmail: row.customerEmail,
    deliveryAddress: row.deliveryAddress,
    paymentMethod: row.paymentMethod,
    paymentStatus: row.paymentStatus,
    paymentId: row.paymentId,
    subtotal: row.subtotal,
    deliveryFee: row.deliveryFee,
    vat: row.vat,
    total: row.total,
    createdAt: row.createdAt,
    acceptedAt: row.acceptedAt,
    readyAt: row.readyAt,
    servedAt: row.servedAt,
    cancelledAt: row.cancelledAt,
    trackingTokenHash: row.trackingTokenHash,
    items: row.items.map((i) => ({
      id: i.id,
      dishId: i.dishId,
      nameVi: i.nameVi,
      nameEn: i.nameEn,
      unitPrice: i.unitPrice,
      qty: i.qty,
      notes: i.notes,
    })),
  };
}

const TABLE_SELECT = {
  id: true,
  name: true,
  zone: true,
  seats: true,
  status: true,
  updatedAt: true,
} satisfies Prisma.DiningTableSelect;

/** Unpaid, non-cancelled dine-in orders = the table's current session. */
export const openTableOrdersWhere = (tableId: string): Prisma.OrderWhereInput => ({
  tableId,
  paymentStatus: PaymentStatus.UNPAID,
  status: { not: OrderStatus.CANCELLED },
  source: { in: [OrderSource.POS, OrderSource.QR] },
});

@Injectable()
export class PrismaOrdersRepository implements OrdersRepository {
  constructor(private readonly db: TransactionHost) {}

  findDishes(ids: readonly string[]): Promise<DishSnapshotSource[]> {
    return this.db.client.dish.findMany({
      where: { id: { in: [...ids] } },
      select: { id: true, nameVi: true, nameEn: true, price: true, inStock: true, deletedAt: true },
    });
  }

  async create(order: NewOrder): Promise<OrderRecord> {
    const { priced } = order;
    const row = await this.db.client.order.create({
      data: {
        id: order.id,
        source: order.source,
        fulfilment: order.fulfilment,
        tableId: order.tableId,
        waiterId: order.waiterId,
        customerId: order.customerId,
        customerName: order.customerName,
        customerPhone: order.customerPhone,
        customerEmail: order.customerEmail,
        deliveryAddress: order.deliveryAddress,
        paymentMethod: order.paymentMethod,
        trackingTokenHash: order.trackingTokenHash,
        subtotal: priced.subtotal,
        deliveryFee: priced.deliveryFee,
        vat: priced.vat,
        total: priced.total,
        items: {
          create: priced.lines.map((line, i) => ({
            id: order.itemIds[i] ?? `${order.id}-${String(i)}`,
            dishId: line.dishId,
            nameVi: line.nameVi,
            nameEn: line.nameEn,
            unitPrice: line.unitPrice,
            qty: line.qty,
            notes: line.notes,
          })),
        },
      },
      include: ORDER_INCLUDE,
    });
    return toOrderRecord(row);
  }

  async findById(id: string): Promise<OrderRecord | null> {
    const row = await this.db.client.order.findUnique({ where: { id }, include: ORDER_INCLUDE });
    return row ? toOrderRecord(row) : null;
  }

  async findByNumber(number: number) {
    const row = await this.db.client.order.findUnique({
      where: { number },
      include: ORDER_INCLUDE,
    });
    return row ? toOrderRecord(row) : null;
  }

  async findByNumbers(numbers: readonly number[]) {
    const rows = await this.db.client.order.findMany({
      where: { number: { in: [...numbers] } },
      include: ORDER_INCLUDE,
    });
    return rows.map(toOrderRecord);
  }

  async list(filter: OrderListFilter): Promise<Paginated<OrderRecord>> {
    const rows = await this.db.client.order.findMany({
      where: {
        ...(filter.statuses?.length ? { status: { in: [...filter.statuses] } } : {}),
        ...(filter.source ? { source: filter.source } : {}),
        ...(filter.tableId ? { tableId: filter.tableId } : {}),
        ...(filter.customerId ? { customerId: filter.customerId } : {}),
        ...(filter.cursor ? { id: { lt: filter.cursor.id } } : {}),
      },
      orderBy: { id: 'desc' },
      take: filter.limit + 1,
      include: ORDER_INCLUDE,
    });
    return paginate(rows.map(toOrderRecord), filter.limit, (o) => ({ id: o.id }));
  }

  async updateStatus(
    id: string,
    status: OrderStatus,
    stamp: OrderTimestampField,
    at: Date,
  ): Promise<OrderRecord> {
    const row = await this.db.client.order.update({
      where: { id },
      data: { status, [stamp]: at },
      include: ORDER_INCLUDE,
    });
    return toOrderRecord(row);
  }

  async findOpenTableOrders(tableId: string): Promise<OrderRecord[]> {
    const rows = await this.db.client.order.findMany({
      where: openTableOrdersWhere(tableId),
      orderBy: { createdAt: 'asc' },
      include: ORDER_INCLUDE,
    });
    return rows.map(toOrderRecord);
  }

  async findKitchenOrdersBefore(before: Date): Promise<OrderRecord[]> {
    const rows = await this.db.client.order.findMany({
      where: {
        status: { in: [OrderStatus.PENDING, OrderStatus.COOKING] },
        createdAt: { lt: before },
      },
      orderBy: { createdAt: 'asc' },
      take: 200,
      include: ORDER_INCLUDE,
    });
    return rows.map(toOrderRecord);
  }

  findTable(id: string): Promise<TableRef | null> {
    return this.db.client.diningTable.findFirst({
      where: { id, deletedAt: null },
      select: TABLE_SELECT,
    });
  }

  setTableStatus(id: string, status: TableStatus): Promise<TableRef> {
    return this.db.client.diningTable.update({
      where: { id },
      data: { status },
      select: TABLE_SELECT,
    });
  }
}
