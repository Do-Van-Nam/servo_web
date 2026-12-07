import { Inject, Injectable } from '@nestjs/common';
import { ErrorCode, type OrderAction, OrderStatus, orderCode } from '@servo/contracts';
import { UNIT_OF_WORK, type UnitOfWork } from '@/core/database/unit-of-work';
import { AppError } from '@/core/errors/app-error';
import { type OrderRecord } from '../domain/order';
import { applyOrderAction } from '../domain/order-status';
import { OrderEventsPublisher } from './order-events';
import { ORDERS_REPOSITORY, type OrdersRepository } from './orders.port';

/** Kitchen / waiter actions: accept, complete, serve, cancel. */
@Injectable()
export class ChangeOrderStatusUseCase {
  constructor(
    @Inject(ORDERS_REPOSITORY) private readonly repo: OrdersRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    private readonly events: OrderEventsPublisher,
  ) {}

  async execute(
    orderId: string,
    action: OrderAction,
    now: Date = new Date(),
  ): Promise<OrderRecord> {
    const updated = await this.uow.run(async () => {
      const order = await this.repo.findById(orderId);
      if (!order) throw new AppError(ErrorCode.NOT_FOUND, 'Order not found');
      const next = applyOrderAction(order.status, action);
      return this.repo.updateStatus(order.id, next.status, next.stamp, now);
    });
    const code = orderCode(updated.number, updated.source);
    await this.events.orderUpdated(updated, code);
    if (updated.status === OrderStatus.READY) await this.events.orderReady(updated, code);
    return updated;
  }
}
