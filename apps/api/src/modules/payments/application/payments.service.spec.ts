import { DEFAULT_VAT_RATE, ErrorCode, type RestaurantInfo } from '@servo/contracts';
import { describe, expect, it, vi } from 'vitest';
import { type AuthUser } from '@/core/auth/auth.types';
import { type UnitOfWork } from '@/core/database/unit-of-work';
import { type MailService } from '@/core/mail/mail.service';
import { type RealtimeService } from '@/core/realtime/realtime.service';
import { type OrderEventsPublisher } from '@/modules/orders/application/order-events';
import { type RestaurantSettingsReader } from '@/modules/settings/application/settings.port';
import { type BillableOrder, type PaymentRecord } from '../domain/payment';
import { type NewPayment, type PaymentsRepository } from './payments.port';
import { PaymentsService } from './payments.service';

class InMemoryPayments implements PaymentsRepository {
  readonly created: NewPayment[] = [];
  constructor(
    private readonly orders: Record<string, BillableOrder[]>,
    private readonly tables = new Set(Object.keys(orders)),
  ) {}
  tableExists(tableId: string) {
    return Promise.resolve(this.tables.has(tableId));
  }
  openOrdersOfTable(tableId: string) {
    return Promise.resolve(this.orders[tableId] ?? []);
  }
  create(p: NewPayment): Promise<PaymentRecord> {
    this.created.push(p);
    this.orders[p.tableId] = [];
    return Promise.resolve({
      id: p.id,
      number: 7412,
      method: p.method,
      tableId: p.tableId,
      tableName: 'B04',
      cashierName: 'Lan',
      subtotal: p.subtotal,
      vat: p.vat,
      total: p.total,
      createdAt: new Date('2026-12-07T12:00:00Z'),
      lines: [],
    });
  }
  findById() {
    return Promise.resolve(null);
  }
}

const uow: UnitOfWork = { run: (work) => work() };
const settings: RestaurantSettingsReader = {
  getRestaurant: () => Promise.resolve({ vatRate: DEFAULT_VAT_RATE } as RestaurantInfo),
  getKitchen: () => Promise.resolve({ lateThresholdMinutes: 15 }),
};
const cashier: AuthUser = {
  id: '0193b6a4-0000-7000-8000-000000000001',
  role: 'WAITER',
  sessionId: 's',
};
const item = (dishId: string, qty: number, unitPrice: number) => ({
  dishId,
  nameVi: dishId,
  nameEn: dishId,
  qty,
  unitPrice,
});

function setup(orders: Record<string, BillableOrder[]>) {
  const repo = new InMemoryPayments(orders);
  const realtime = { publish: vi.fn().mockResolvedValue(undefined) };
  const orderEvents = { tableUpdated: vi.fn().mockResolvedValue(undefined) };
  const mail = { send: vi.fn().mockResolvedValue(undefined) };
  const service = new PaymentsService(
    repo,
    uow,
    settings,
    realtime as unknown as RealtimeService,
    orderEvents as unknown as OrderEventsPublisher,
    mail as unknown as MailService,
  );
  return { repo, realtime, orderEvents, service };
}

describe('PaymentsService.pay', () => {
  it('settles every open order of the table with server-computed totals', async () => {
    const { repo, realtime, orderEvents, service } = setup({
      t1: [
        { id: 'o1', items: [item('pho', 2, 65_000)] },
        { id: 'o2', items: [item('tra', 2, 15_000)] },
      ],
    });
    const payment = await service.pay({ tableId: 't1', method: 'CASH' }, cashier);

    expect(repo.created[0]).toMatchObject({
      tableId: 't1',
      cashierId: cashier.id,
      subtotal: 160_000,
      vat: 12_800,
      total: 172_800,
      orderIds: ['o1', 'o2'],
    });
    expect(payment.code).toBe('HD7412');
    expect(realtime.publish).toHaveBeenCalledWith(
      'staff',
      'payment.created',
      expect.objectContaining({ total: 172_800 }),
    );
    expect(orderEvents.tableUpdated).toHaveBeenCalledWith({ id: 't1', status: 'FREE' });
  });

  it('refuses a table with nothing to bill', async () => {
    const { service } = setup({ t1: [] });
    await expect(service.pay({ tableId: 't1', method: 'CARD' }, cashier)).rejects.toMatchObject({
      code: ErrorCode.TABLE_NOTHING_TO_BILL,
    });
  });

  it('404s an unknown table', async () => {
    const { service } = setup({});
    await expect(service.pay({ tableId: 'nope', method: 'CASH' }, cashier)).rejects.toMatchObject({
      code: ErrorCode.NOT_FOUND,
    });
  });
});
