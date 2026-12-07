import { Inject, Injectable, Logger } from '@nestjs/common';
import {
  NotificationType,
  type OrderEvent,
  OrderSource,
  RealtimeEvent,
  Role,
  type TableEvent,
} from '@servo/contracts';
import { type Notifier, NOTIFIER, type NotifyCommand } from '@/core/notify/notifier.port';
import { RealtimeService, Topics } from '@/core/realtime/realtime.service';
import { type OrderRecord } from '../domain/order';
import { type TableRef } from './orders.port';

/**
 * Side effects after a commit: realtime fan-out + notifications. Never throws —
 * the business operation already succeeded.
 */
@Injectable()
export class OrderEventsPublisher {
  private readonly logger = new Logger(OrderEventsPublisher.name);

  constructor(
    private readonly realtime: RealtimeService,
    @Inject(NOTIFIER) private readonly notifier: Notifier,
  ) {}

  async orderCreated(order: OrderRecord, code: string): Promise<void> {
    const event = orderEvent(order, code);
    await this.safe(async () => {
      await this.realtime.publish(Topics.staff, RealtimeEvent.ORDER_CREATED, event);
      await this.realtime.publish(Topics.order(order.id), RealtimeEvent.ORDER_CREATED, event);
      if (order.tableId) {
        await this.realtime.publish(
          Topics.table(order.tableId),
          RealtimeEvent.ORDER_CREATED,
          event,
        );
      }
    });
    await this.notify({
      type: NotificationType.ORDER_CREATED,
      recipients: { roles: [Role.CHEF, Role.MANAGER] },
      params: { code, table: order.tableName ?? '' },
      link: '/admin/kitchen',
    });
  }

  async orderUpdated(order: OrderRecord, code: string): Promise<void> {
    const event = orderEvent(order, code);
    await this.safe(async () => {
      await this.realtime.publish(Topics.staff, RealtimeEvent.ORDER_UPDATED, event);
      await this.realtime.publish(Topics.order(order.id), RealtimeEvent.ORDER_UPDATED, event);
      if (order.tableId) {
        await this.realtime.publish(
          Topics.table(order.tableId),
          RealtimeEvent.ORDER_UPDATED,
          event,
        );
      }
    });
  }

  /** ORDER_READY: the waiter who took a POS order, any waiter for QR, the customer for web. */
  async orderReady(order: OrderRecord, code: string): Promise<void> {
    const params = { code, table: order.tableName ?? '' };
    if (order.source === OrderSource.WEB) {
      if (order.customerId) {
        await this.notify({
          type: NotificationType.ORDER_READY,
          recipients: { userIds: [order.customerId] },
          params,
          link: `/orders/${code}`,
        });
      }
      return;
    }
    await this.notify({
      type: NotificationType.ORDER_READY,
      recipients: order.waiterId ? { userIds: [order.waiterId] } : { roles: [Role.WAITER] },
      params,
      link: '/admin/kitchen',
    });
  }

  async tableUpdated(table: Pick<TableRef, 'id' | 'status'>): Promise<void> {
    const event: TableEvent = { tableId: table.id, status: table.status };
    await this.safe(async () => {
      await this.realtime.publish(Topics.staff, RealtimeEvent.TABLE_UPDATED, event);
      await this.realtime.publish(Topics.table(table.id), RealtimeEvent.TABLE_UPDATED, event);
    });
  }

  async notify(command: NotifyCommand): Promise<void> {
    await this.safe(() => this.notifier.notify(command));
  }

  private async safe(work: () => Promise<void>): Promise<void> {
    try {
      await work();
    } catch (error) {
      this.logger.warn(`side effect failed: ${(error as Error).message}`);
    }
  }
}

const orderEvent = (order: OrderRecord, code: string): OrderEvent => ({
  orderId: order.id,
  code,
  status: order.status,
  tableId: order.tableId,
});
