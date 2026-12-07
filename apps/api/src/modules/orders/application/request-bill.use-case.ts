import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode, NotificationType, Role } from '@servo/contracts';
import { UNIT_OF_WORK, type UnitOfWork } from '@/core/database/unit-of-work';
import { AppError } from '@/core/errors/app-error';
import { nextTableStatus } from '../domain/table-lifecycle';
import { OrderEventsPublisher } from './order-events';
import { ORDERS_REPOSITORY, type OrdersRepository, type TableRef } from './orders.port';

/** Table → BILLING and waiters are told (from the QR page or the waiter app). Exported. */
@Injectable()
export class RequestBillUseCase {
  constructor(
    @Inject(ORDERS_REPOSITORY) private readonly repo: OrdersRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    private readonly events: OrderEventsPublisher,
  ) {}

  async execute(tableId: string): Promise<TableRef> {
    const { table, changed } = await this.uow.run(async () => {
      const current = await this.repo.findTable(tableId);
      if (!current) throw new AppError(ErrorCode.NOT_FOUND, 'Table not found');
      const open = await this.repo.findOpenTableOrders(tableId);
      if (open.length === 0) {
        throw new AppError(ErrorCode.TABLE_NOTHING_TO_BILL, 'Nothing to bill on this table');
      }
      const next = nextTableStatus(current.status, 'bill_requested');
      if (next === current.status) return { table: current, changed: false };
      return { table: await this.repo.setTableStatus(tableId, next), changed: true };
    });
    if (changed) {
      await this.events.tableUpdated(table);
      await this.events.notify({
        type: NotificationType.TABLE_BILL_REQUESTED,
        recipients: { roles: [Role.WAITER, Role.MANAGER] },
        params: { table: table.name },
        link: '/admin/tables',
      });
    }
    return table;
  }
}
