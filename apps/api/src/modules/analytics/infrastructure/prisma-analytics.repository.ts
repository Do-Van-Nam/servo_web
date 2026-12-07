import { Injectable } from '@nestjs/common';
import {
  ACTIVE_ORDER_STATUSES,
  OrderSource,
  OrderStatus,
  PaymentStatus,
  type TableStatus,
} from '@servo/contracts';
import { TransactionHost } from '@/core/database/prisma.service';
import { type AnalyticsRepository, type LiveOrderRow } from '../application/analytics.port';
import { type RevenueEntry, type SoldItem } from '../domain/metrics';

@Injectable()
export class PrismaAnalyticsRepository implements AnalyticsRepository {
  constructor(private readonly db: TransactionHost) {}

  async revenue(from: Date, to: Date): Promise<RevenueEntry[]> {
    const [payments, webOrders] = await Promise.all([
      this.db.client.payment.findMany({
        where: { createdAt: { gte: from, lt: to } },
        select: { createdAt: true, total: true, method: true },
      }),
      this.db.client.order.findMany({
        where: {
          source: OrderSource.WEB,
          paymentStatus: PaymentStatus.PAID,
          paymentId: null,
          status: { not: OrderStatus.CANCELLED },
          createdAt: { gte: from, lt: to },
        },
        select: { createdAt: true, total: true, paymentMethod: true },
      }),
    ]);
    return [
      ...payments.map((p) => ({ at: p.createdAt, amount: p.total, method: p.method })),
      ...webOrders.map((o) => ({ at: o.createdAt, amount: o.total, method: o.paymentMethod })),
    ];
  }

  async orderTimes(from: Date, to: Date): Promise<Date[]> {
    const rows = await this.db.client.order.findMany({
      where: { status: { not: OrderStatus.CANCELLED }, createdAt: { gte: from, lt: to } },
      select: { createdAt: true },
    });
    return rows.map((r) => r.createdAt);
  }

  async soldItems(from: Date, to: Date): Promise<SoldItem[]> {
    const rows = await this.db.client.orderItem.findMany({
      where: {
        order: {
          paymentStatus: PaymentStatus.PAID,
          status: { not: OrderStatus.CANCELLED },
          createdAt: { gte: from, lt: to },
        },
      },
      select: {
        dishId: true,
        nameVi: true,
        nameEn: true,
        qty: true,
        unitPrice: true,
        dish: {
          select: { categoryId: true, category: { select: { nameVi: true, nameEn: true } } },
        },
      },
    });
    return rows.map((r) => ({
      dishId: r.dishId,
      nameVi: r.nameVi,
      nameEn: r.nameEn,
      qty: r.qty,
      unitPrice: r.unitPrice,
      categoryId: r.dish.categoryId,
      categoryNameVi: r.dish.category.nameVi,
      categoryNameEn: r.dish.category.nameEn,
    }));
  }

  async tableCounts(): Promise<{ status: TableStatus; count: number }[]> {
    const rows = await this.db.client.diningTable.groupBy({
      by: ['status'],
      where: { deletedAt: null },
      _count: { _all: true },
    });
    return rows.map((r) => ({ status: r.status, count: r._count._all }));
  }

  kitchenOrders(): Promise<{ status: OrderStatus; createdAt: Date }[]> {
    return this.db.client.order.findMany({
      where: { status: { in: [OrderStatus.PENDING, OrderStatus.COOKING] } },
      select: { status: true, createdAt: true },
    });
  }

  async liveOrders(limit: number): Promise<LiveOrderRow[]> {
    const rows = await this.db.client.order.findMany({
      where: { status: { in: [...ACTIVE_ORDER_STATUSES] } },
      orderBy: { id: 'desc' },
      take: limit,
      select: {
        id: true,
        number: true,
        source: true,
        fulfilment: true,
        status: true,
        createdAt: true,
        table: { select: { name: true } },
        items: { select: { qty: true } },
      },
    });
    return rows.map((r) => ({
      id: r.id,
      number: r.number,
      source: r.source,
      fulfilment: r.fulfilment,
      status: r.status,
      createdAt: r.createdAt,
      tableName: r.table?.name ?? null,
      itemCount: r.items.reduce((n, i) => n + i.qty, 0),
    }));
  }
}
