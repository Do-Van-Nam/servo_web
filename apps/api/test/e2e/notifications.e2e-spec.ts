import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Argon2PasswordHasher } from '@/core/crypto/password-hasher';
import { API, BrowserClient, createTestApp, resetDatabase, skipE2e, type TestApp } from './harness';

/**
 * QR order → ORDER_CREATED for chefs, through the real BullMQ `notifications` queue: the email
 * channel is only reachable via a dispatched job, so a queue that rejects jobs (e.g. an invalid
 * custom job id) fails this test instead of being swallowed by the notifier.
 */
describe.skipIf(skipE2e)('notifications (e2e)', () => {
  let t: TestApp;

  beforeAll(async () => {
    t = await createTestApp();
  });
  afterAll(async () => {
    await t.close();
  });
  beforeEach(async () => {
    await resetDatabase(t.prisma);
  });

  it('a QR order notifies the chef in-app and by email (opted in) via the queue', async () => {
    const email = 'chef@servo.local';
    await t.prisma.user.create({
      data: {
        id: uuidv7(),
        email,
        name: 'Chef',
        role: 'CHEF',
        passwordHash: await new Argon2PasswordHasher().hash('Servo@12345'),
      },
    });
    const category = await t.prisma.category.create({
      data: { id: uuidv7(), slug: 'mon-chinh', nameVi: 'Món chính', nameEn: 'Mains' },
    });
    const dish = await t.prisma.dish.create({
      data: {
        id: uuidv7(),
        categoryId: category.id,
        nameVi: 'Bò lúc lắc',
        nameEn: 'Shaking beef',
        price: 185_000,
      },
    });
    const table = await t.prisma.diningTable.create({
      data: { id: uuidv7(), name: 'B01', seats: 4, zone: 'INDOOR', qrToken: uuidv7() },
    });

    const chef = new BrowserClient(t.app);
    await chef.post(`${API}/auth/login`, { email, password: 'Servo@12345' });
    const prefs = await chef.send('put', `${API}/me/notification-prefs`, {
      items: [{ type: 'ORDER_CREATED', channels: { IN_APP: true, EMAIL: true, PUSH: false } }],
    });
    expect(prefs.status).toBe(200);

    const guest = new BrowserClient(t.app);
    const order = await guest.post(`${API}/qr/${table.qrToken}/orders`, {
      lines: [{ dishId: dish.id, qty: 1, notes: [] }],
    });
    expect(order.status).toBe(201);

    const mail = await t.mail.waitFor('notification', email);
    expect(mail?.to).toBe(email);

    const unread = await chef.get(`${API}/notifications/unread-count`);
    expect(unread.body).toEqual({ count: 1 });
    const list = await chef.get(`${API}/notifications`);
    expect(list.body.items).toHaveLength(1);
    expect(list.body.items[0]).toMatchObject({
      type: 'ORDER_CREATED',
      link: '/admin/kitchen',
      readAt: null,
    });
  });
});
