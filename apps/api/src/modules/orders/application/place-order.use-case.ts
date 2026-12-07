import { Inject, Injectable } from '@nestjs/common';
import {
  ErrorCode,
  Fulfilment,
  type Locale,
  type OrderLineInput,
  OrderSource,
  orderCode,
  type PlaceWebOrderRequest,
} from '@servo/contracts';
import { uuidv7 } from 'uuidv7';
import { AppConfig } from '@/core/config/app-config';
import { UNIT_OF_WORK, type UnitOfWork } from '@/core/database/unit-of-work';
import { AppError } from '@/core/errors/app-error';
import { MailService } from '@/core/mail/mail.service';
import {
  RESTAURANT_SETTINGS,
  type RestaurantSettingsReader,
} from '@/modules/settings/application/settings.port';
import { type OrderRecord } from '../domain/order';
import { priceOrder } from '../domain/pricing';
import { nextTableStatus } from '../domain/table-lifecycle';
import { OrderEventsPublisher } from './order-events';
import {
  ORDERS_REPOSITORY,
  type OrdersRepository,
  type NewOrder,
  type TableRef,
} from './orders.port';
import { hashToken, newTrackingToken } from './tracking-token';

export type PlaceOrderInput =
  | { source: 'POS'; tableId: string; waiterId: string; lines: readonly OrderLineInput[] }
  | { source: 'QR'; tableId: string; lines: readonly OrderLineInput[] }
  | {
      source: 'WEB';
      request: PlaceWebOrderRequest;
      customerId: string | null;
      locale: Locale;
    };

export interface PlaceOrderResult {
  order: OrderRecord;
  code: string;
  /** Guest tracking secret (web orders only). */
  trackingToken: string | null;
}

/** One use case for every channel: POS (waiter app), QR at the table and website checkout. */
@Injectable()
export class PlaceOrderUseCase {
  constructor(
    @Inject(ORDERS_REPOSITORY) private readonly repo: OrdersRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(RESTAURANT_SETTINGS) private readonly settings: RestaurantSettingsReader,
    private readonly events: OrderEventsPublisher,
    private readonly mail: MailService,
    private readonly config: AppConfig,
  ) {}

  async execute(input: PlaceOrderInput): Promise<PlaceOrderResult> {
    const restaurant = await this.settings.getRestaurant();
    const trackingToken = input.source === OrderSource.WEB ? newTrackingToken() : null;

    const { order, table } = await this.uow.run(async () => {
      const lines = input.source === OrderSource.WEB ? input.request.lines : input.lines;
      const dishes = await this.repo.findDishes([...new Set(lines.map((l) => l.dishId))]);

      let table: TableRef | null = null;
      if (input.source !== OrderSource.WEB) {
        table = await this.repo.findTable(input.tableId);
        if (!table) throw new AppError(ErrorCode.NOT_FOUND, 'Table not found');
      }

      const deliveryFee =
        input.source === OrderSource.WEB && input.request.fulfilment === Fulfilment.DELIVERY
          ? restaurant.deliveryFee
          : 0;
      const priced = priceOrder(lines, dishes, restaurant.vatRate, deliveryFee);
      const order = await this.repo.create(
        this.newOrder(input, priced, table, trackingToken ? hashToken(trackingToken) : null),
      );

      if (table) {
        const next = nextTableStatus(table.status, 'order_placed');
        if (next !== table.status) table = await this.repo.setTableStatus(table.id, next);
        else table = null;
      }
      return { order, table };
    });

    const code = orderCode(order.number, order.source);
    await this.events.orderCreated(order, code);
    if (table) await this.events.tableUpdated(table);
    if (input.source === OrderSource.WEB && input.request.customerEmail && trackingToken) {
      await this.sendConfirmation(
        order,
        code,
        trackingToken,
        input.request.customerEmail,
        input.locale,
      );
    }
    return { order, code, trackingToken };
  }

  private newOrder(
    input: PlaceOrderInput,
    priced: NewOrder['priced'],
    table: TableRef | null,
    trackingTokenHash: string | null,
  ): NewOrder {
    const base = {
      id: uuidv7(),
      priced,
      itemIds: priced.lines.map(() => uuidv7()),
      trackingTokenHash,
    };
    if (input.source === OrderSource.WEB) {
      const r = input.request;
      return {
        ...base,
        source: OrderSource.WEB,
        fulfilment: r.fulfilment,
        tableId: null,
        waiterId: null,
        customerId: input.customerId,
        customerName: r.customerName,
        customerPhone: r.customerPhone,
        customerEmail: r.customerEmail ?? null,
        deliveryAddress: r.fulfilment === Fulfilment.DELIVERY ? (r.deliveryAddress ?? null) : null,
        paymentMethod: r.paymentMethod,
      };
    }
    return {
      ...base,
      source: input.source,
      fulfilment: Fulfilment.DINE_IN,
      tableId: table?.id ?? input.tableId,
      waiterId: input.source === OrderSource.POS ? input.waiterId : null,
      customerId: null,
      customerName: null,
      customerPhone: null,
      customerEmail: null,
      deliveryAddress: null,
      paymentMethod: null,
    };
  }

  private async sendConfirmation(
    order: OrderRecord,
    code: string,
    token: string,
    to: string,
    locale: Locale,
  ): Promise<void> {
    const base = this.config.env.WEB_PUBLIC_URL.replace(/\/$/, '');
    const prefix = locale === 'en' ? '/en' : '';
    await this.mail.send({
      template: 'order-confirmation',
      to,
      locale,
      props: {
        name: order.customerName ?? '',
        code,
        trackUrl: `${base}${prefix}/orders/${code}?token=${encodeURIComponent(token)}`,
        lines: order.items.map((i) => ({
          name: locale === 'en' ? i.nameEn : i.nameVi,
          qty: i.qty,
          total: i.qty * i.unitPrice,
        })),
        subtotal: order.subtotal,
        deliveryFee: order.deliveryFee,
        vat: order.vat,
        total: order.total,
      },
    });
  }
}
