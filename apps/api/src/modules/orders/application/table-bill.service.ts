import { Inject, Injectable } from '@nestjs/common';
import { type Bill, ErrorCode, type QrSession } from '@servo/contracts';
import { AppError } from '@/core/errors/app-error';
import {
  RESTAURANT_SETTINGS,
  type RestaurantSettingsReader,
} from '@/modules/settings/application/settings.port';
import { buildBill } from '../domain/bill';
import { toOrder } from './order.mapper';
import { ORDERS_REPOSITORY, type OrdersRepository } from './orders.port';

/** Current bill of a table = its unpaid, non-cancelled dine-in orders ("rounds"). Exported. */
@Injectable()
export class TableBillService {
  constructor(
    @Inject(ORDERS_REPOSITORY) private readonly repo: OrdersRepository,
    @Inject(RESTAURANT_SETTINGS) private readonly settings: RestaurantSettingsReader,
  ) {}

  async bill(tableId: string): Promise<Bill> {
    const table = await this.repo.findTable(tableId);
    if (!table) throw new AppError(ErrorCode.NOT_FOUND, 'Table not found');
    const orders = await this.repo.findOpenTableOrders(tableId);
    const { vatRate } = await this.settings.getRestaurant();
    const summary = buildBill(orders, vatRate);
    return {
      tableId: table.id,
      tableName: table.name,
      orderIds: orders.map((o) => o.id),
      lines: summary.lines,
      subtotal: summary.subtotal,
      vatRate,
      vat: summary.vat,
      total: summary.total,
    };
  }

  async session(tableId: string): Promise<QrSession> {
    const table = await this.repo.findTable(tableId);
    if (!table) throw new AppError(ErrorCode.NOT_FOUND, 'Table not found');
    const orders = (await this.repo.findOpenTableOrders(tableId)).sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime(),
    );
    const { vatRate } = await this.settings.getRestaurant();
    const summary = buildBill(orders, vatRate);
    const latest = orders.reduce(
      (max, o) => Math.max(max, o.createdAt.getTime()),
      table.updatedAt.getTime(),
    );
    return {
      table: {
        id: table.id,
        name: table.name,
        zone: table.zone,
        seats: table.seats,
        status: table.status,
      },
      rounds: orders.map((o, i) => ({ ...toOrder(o), round: i + 1 })),
      subtotal: summary.subtotal,
      vat: summary.vat,
      total: summary.total,
      updatedAt: new Date(latest).toISOString(),
    };
  }
}
