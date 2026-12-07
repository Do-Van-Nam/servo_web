import { Inject, Injectable } from '@nestjs/common';
import { NotificationType, orderCode, Role } from '@servo/contracts';
import {
  RESTAURANT_SETTINGS,
  type RestaurantSettingsReader,
} from '@/modules/settings/application/settings.port';
import { minutesSince } from '../domain/order-status';
import { OrderEventsPublisher } from './order-events';
import {
  LATE_ORDER_LEDGER,
  type LateOrderLedger,
  ORDERS_REPOSITORY,
  type OrdersRepository,
} from './orders.port';

/** Raises ORDER_LATE once per order that stays in the kitchen past the threshold. */
@Injectable()
export class FlagLateOrdersUseCase {
  constructor(
    @Inject(ORDERS_REPOSITORY) private readonly repo: OrdersRepository,
    @Inject(LATE_ORDER_LEDGER) private readonly ledger: LateOrderLedger,
    @Inject(RESTAURANT_SETTINGS) private readonly settings: RestaurantSettingsReader,
    private readonly events: OrderEventsPublisher,
  ) {}

  async execute(now: Date = new Date()): Promise<number> {
    const { lateThresholdMinutes } = await this.settings.getKitchen();
    const before = new Date(now.getTime() - lateThresholdMinutes * 60_000);
    const late = await this.repo.findKitchenOrdersBefore(before);
    let flagged = 0;
    for (const order of late) {
      if (!(await this.ledger.markOnce(order.id))) continue;
      flagged += 1;
      await this.events.notify({
        type: NotificationType.ORDER_LATE,
        recipients: { roles: [Role.CHEF, Role.MANAGER] },
        params: {
          code: orderCode(order.number, order.source),
          table: order.tableName ?? '',
          minutes: minutesSince(order.createdAt, now),
        },
        link: '/admin/kitchen',
      });
    }
    return flagged;
  }
}
