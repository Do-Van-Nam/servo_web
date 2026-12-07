import { ErrorCode, type RestaurantInfo } from '@servo/contracts';
import { describe, expect, it, vi } from 'vitest';
import { AppConfig } from '@/core/config/app-config';
import { parseEnv } from '@/core/config/env.schema';
import { type UnitOfWork } from '@/core/database/unit-of-work';
import { type MailService } from '@/core/mail/mail.service';
import { type RestaurantSettingsReader } from '@/modules/settings/application/settings.port';
import { type OrderRecord } from '../domain/order';
import { type OrderEventsPublisher } from './order-events';
import { type NewOrder, type OrdersRepository, type TableRef } from './orders.port';
import { PlaceOrderUseCase } from './place-order.use-case';
import { tokenMatches } from './tracking-token';

const DISH = '0193b6a4-0000-7000-8000-0000000000d1';
const TABLE = '0193b6a4-0000-7000-8000-0000000000t1';

function makeRepo(table: TableRef | null) {
  const created: NewOrder[] = [];
  const statuses: string[] = [];
  const repo: Partial<OrdersRepository> = {
    findDishes: () =>
      Promise.resolve([
        { id: DISH, nameVi: 'Phở', nameEn: 'Pho', price: 65_000, inStock: true, deletedAt: null },
      ]),
    findTable: () => Promise.resolve(table),
    setTableStatus: (id, status) => {
      statuses.push(status);
      return Promise.resolve({ ...(table as TableRef), id, status });
    },
    create: (o) => {
      created.push(o);
      const record: OrderRecord = {
        id: o.id,
        number: 1051,
        source: o.source,
        fulfilment: o.fulfilment,
        status: 'PENDING',
        tableId: o.tableId,
        tableName: table?.name ?? null,
        waiterId: o.waiterId,
        waiterName: null,
        customerId: o.customerId,
        customerName: o.customerName,
        customerPhone: o.customerPhone,
        customerEmail: o.customerEmail,
        deliveryAddress: o.deliveryAddress,
        paymentMethod: o.paymentMethod,
        paymentStatus: 'UNPAID',
        paymentId: null,
        subtotal: o.priced.subtotal,
        deliveryFee: o.priced.deliveryFee,
        vat: o.priced.vat,
        total: o.priced.total,
        createdAt: new Date(),
        acceptedAt: null,
        readyAt: null,
        servedAt: null,
        cancelledAt: null,
        items: o.priced.lines.map((l, i) => ({ ...l, id: o.itemIds[i] ?? '' })),
      };
      return Promise.resolve(record);
    },
  };
  return { repo: repo as OrdersRepository, created, statuses };
}

function setup(table: TableRef | null) {
  const { repo, created, statuses } = makeRepo(table);
  const uow: UnitOfWork = { run: (work) => work() };
  const settings: RestaurantSettingsReader = {
    getRestaurant: () => Promise.resolve({ vatRate: 0.08, deliveryFee: 20_000 } as RestaurantInfo),
    getKitchen: () => Promise.resolve({ lateThresholdMinutes: 15 }),
  };
  const events = {
    orderCreated: vi.fn().mockResolvedValue(undefined),
    tableUpdated: vi.fn().mockResolvedValue(undefined),
  };
  const mail = { send: vi.fn().mockResolvedValue(undefined) };
  const config = new AppConfig(
    parseEnv({
      DATABASE_URL: 'postgresql://test@localhost/test',
      JWT_ACCESS_SECRET: 'x'.repeat(32),
      CSRF_SECRET: 'y'.repeat(32),
      WEB_PUBLIC_URL: 'http://localhost:3000',
    }),
  );
  const useCase = new PlaceOrderUseCase(
    repo,
    uow,
    settings,
    events as unknown as OrderEventsPublisher,
    mail as unknown as MailService,
    config,
  );
  return { useCase, created, statuses, events, mail };
}

describe('PlaceOrderUseCase', () => {
  it('web delivery: adds the delivery fee, issues a tracking token, mails a confirmation', async () => {
    const { useCase, created, mail } = setup(null);
    const result = await useCase.execute({
      source: 'WEB',
      customerId: null,
      locale: 'en',
      request: {
        fulfilment: 'DELIVERY',
        customerName: 'Minh',
        customerPhone: '0903118274',
        customerEmail: 'minh@example.com',
        deliveryAddress: '12 Lê Lợi, Q1',
        paymentMethod: 'CASH',
        lines: [{ dishId: DISH, qty: 2, notes: [] }],
      },
    });
    expect(result.code).toBe('W1051');
    expect(result.order).toMatchObject({
      subtotal: 130_000,
      deliveryFee: 20_000,
      vat: 10_400,
      total: 160_400,
    });
    expect(result.trackingToken).toBeTruthy();
    expect(tokenMatches(result.trackingToken ?? '', created[0]?.trackingTokenHash ?? null)).toBe(
      true,
    );
    expect(mail.send).toHaveBeenCalledWith(
      expect.objectContaining({
        template: 'order-confirmation',
        to: 'minh@example.com',
        props: expect.objectContaining({
          trackUrl: expect.stringContaining('/en/orders/W1051?token='),
        }),
      }),
    );
  });

  it('pickup has no delivery fee', async () => {
    const { useCase } = setup(null);
    const result = await useCase.execute({
      source: 'WEB',
      customerId: null,
      locale: 'vi',
      request: {
        fulfilment: 'PICKUP',
        customerName: 'Minh',
        customerPhone: '0903118274',
        paymentMethod: 'CASH',
        lines: [{ dishId: DISH, qty: 1, notes: [] }],
      },
    });
    expect(result.order.deliveryFee).toBe(0);
  });

  it('QR order on a free table seats it (FREE → SERVING) and publishes the change', async () => {
    const table: TableRef = {
      id: TABLE,
      name: 'B04',
      zone: 'INDOOR',
      seats: 4,
      status: 'FREE',
      updatedAt: new Date(),
    };
    const { useCase, statuses, events } = setup(table);
    const result = await useCase.execute({
      source: 'QR',
      tableId: TABLE,
      lines: [{ dishId: DISH, qty: 1, notes: [] }],
    });
    expect(result.trackingToken).toBeNull();
    expect(result.order.fulfilment).toBe('DINE_IN');
    expect(statuses).toEqual(['SERVING']);
    expect(events.tableUpdated).toHaveBeenCalledTimes(1);
  });

  it('404s when the table does not exist', async () => {
    const { useCase } = setup(null);
    await expect(
      useCase.execute({
        source: 'POS',
        tableId: TABLE,
        waiterId: 'w',
        lines: [{ dishId: DISH, qty: 1, notes: [] }],
      }),
    ).rejects.toMatchObject({ code: ErrorCode.NOT_FOUND });
  });
});
