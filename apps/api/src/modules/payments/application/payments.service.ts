import { Inject, Injectable } from '@nestjs/common';
import {
  type CreatePaymentRequest,
  ErrorCode,
  type Payment,
  RealtimeEvent,
  receiptCode,
  TableStatus,
  type PaymentEvent,
} from '@servo/contracts';
import { uuidv7 } from 'uuidv7';
import { type AuthUser } from '@/core/auth/auth.types';
import { UNIT_OF_WORK, type UnitOfWork } from '@/core/database/unit-of-work';
import { AppError } from '@/core/errors/app-error';
import { MailService } from '@/core/mail/mail.service';
import { RealtimeService, Topics } from '@/core/realtime/realtime.service';
import { OrderEventsPublisher } from '@/modules/orders/application/order-events';
import {
  RESTAURANT_SETTINGS,
  type RestaurantSettingsReader,
} from '@/modules/settings/application/settings.port';
import { type PaymentRecord, settleTable } from '../domain/payment';
import { PAYMENTS_REPOSITORY, type PaymentsRepository } from './payments.port';

export const toPayment = (p: PaymentRecord): Payment => ({
  id: p.id,
  number: p.number,
  code: receiptCode(p.number),
  tableId: p.tableId,
  tableName: p.tableName,
  method: p.method,
  lines: p.lines,
  subtotal: p.subtotal,
  vat: p.vat,
  total: p.total,
  cashierName: p.cashierName,
  createdAt: p.createdAt.toISOString(),
});

/** Table checkout: one payment settles every open order, then the table is free again. */
@Injectable()
export class PaymentsService {
  constructor(
    @Inject(PAYMENTS_REPOSITORY) private readonly repo: PaymentsRepository,
    @Inject(UNIT_OF_WORK) private readonly uow: UnitOfWork,
    @Inject(RESTAURANT_SETTINGS) private readonly settings: RestaurantSettingsReader,
    private readonly realtime: RealtimeService,
    private readonly orderEvents: OrderEventsPublisher,
    private readonly mail: MailService,
  ) {}

  async pay(input: CreatePaymentRequest, cashier: AuthUser): Promise<Payment> {
    const { vatRate } = await this.settings.getRestaurant();
    const payment = await this.uow.run(async () => {
      if (!(await this.repo.tableExists(input.tableId))) {
        throw new AppError(ErrorCode.NOT_FOUND, 'Table not found');
      }
      const orders = await this.repo.openOrdersOfTable(input.tableId);
      const bill = settleTable(orders, vatRate);
      return this.repo.create({
        id: uuidv7(),
        method: input.method,
        tableId: input.tableId,
        cashierId: cashier.id,
        subtotal: bill.subtotal,
        vat: bill.vat,
        total: bill.total,
        orderIds: orders.map((o) => o.id),
      });
    });

    const event: PaymentEvent = {
      paymentId: payment.id,
      tableId: payment.tableId,
      total: payment.total,
    };
    await this.realtime.publish(Topics.staff, RealtimeEvent.PAYMENT_CREATED, event);
    if (payment.tableId) {
      await this.orderEvents.tableUpdated({ id: payment.tableId, status: TableStatus.FREE });
    }
    return toPayment(payment);
  }

  async get(id: string): Promise<Payment> {
    return toPayment(await this.find(id));
  }

  async sendReceipt(id: string, email: string): Promise<void> {
    const p = await this.find(id);
    await this.mail.send({
      template: 'receipt',
      to: email,
      locale: 'vi',
      props: {
        code: receiptCode(p.number),
        tableName: p.tableName,
        method: p.method,
        paidAt: p.createdAt.toISOString(),
        lines: p.lines.map((l) => ({ name: l.nameVi, qty: l.qty, total: l.total })),
        subtotal: p.subtotal,
        vat: p.vat,
        total: p.total,
      },
    });
  }

  private async find(id: string): Promise<PaymentRecord> {
    const p = await this.repo.findById(id);
    if (!p) throw new AppError(ErrorCode.NOT_FOUND, 'Payment not found');
    return p;
  }
}
