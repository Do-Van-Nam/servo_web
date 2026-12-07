import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode, NotificationType, Role } from '@servo/contracts';
import { AppError } from '@/core/errors/app-error';
import { OrderEventsPublisher } from './order-events';
import { ORDERS_REPOSITORY, type OrdersRepository } from './orders.port';

/** Guest presses "Call staff" on the QR page. Exported. */
@Injectable()
export class CallStaffUseCase {
  constructor(
    @Inject(ORDERS_REPOSITORY) private readonly repo: OrdersRepository,
    private readonly events: OrderEventsPublisher,
  ) {}

  async execute(tableId: string): Promise<void> {
    const table = await this.repo.findTable(tableId);
    if (!table) throw new AppError(ErrorCode.NOT_FOUND, 'Table not found');
    await this.events.notify({
      type: NotificationType.TABLE_CALL_STAFF,
      recipients: { roles: [Role.WAITER] },
      params: { table: table.name },
      link: '/admin/tables',
    });
  }
}
