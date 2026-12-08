import { uuidv7 } from 'uuidv7';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Argon2PasswordHasher } from '@/core/crypto/password-hasher';
import { API, BrowserClient, createTestApp, resetDatabase, skipE2e, type TestApp } from './harness';

describe.skipIf(skipE2e)('staff management (e2e)', () => {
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

  const signInAs = async (role: 'MANAGER' | 'ADMIN') => {
    const email = `${role.toLowerCase()}@servo.local`;
    await t.prisma.user.create({
      data: {
        id: uuidv7(),
        email,
        name: role,
        role,
        passwordHash: await new Argon2PasswordHasher().hash('Servo@12345'),
      },
    });
    const client = new BrowserClient(t.app);
    await client.post(`${API}/auth/login`, { email, password: 'Servo@12345' });
    return client;
  };

  it('manager creates a waiter (invite email), cannot create a manager, can delete + restore', async () => {
    const manager = await signInAs('MANAGER');
    const created = await manager.post(`${API}/staff`, {
      name: 'Nguyễn Thị Linh',
      email: 'linh@servo.local',
      phone: '0903 118 274',
      role: 'WAITER',
      shift: 'AFTERNOON',
      pin: '1111',
    });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ role: 'WAITER', hasPin: true, phone: '0903118274' });
    const invite = await t.mail.waitFor('staff-invite', 'linh@servo.local');
    expect(invite?.template === 'staff-invite' && invite.props.url).toContain('invite=1');

    const forbidden = await manager.post(`${API}/staff`, {
      name: 'Phạm Hà',
      email: 'ha@servo.local',
      phone: '0909661432',
      role: 'MANAGER',
      shift: 'EVENING',
    });
    expect(forbidden.status).toBe(403);

    const id = created.body.id as string;
    expect((await manager.send('delete', `${API}/staff/${id}`)).status).toBe(200);
    expect((await manager.get(`${API}/staff`)).body.items).toHaveLength(1);
    expect((await manager.post(`${API}/staff/${id}/restore`)).status).toBe(200);
    expect((await manager.get(`${API}/staff`)).body.items).toHaveLength(2);
  });

  it('rejects a duplicate PIN within the same role', async () => {
    const admin = await signInAs('ADMIN');
    const base = { phone: '0912445809', role: 'WAITER', shift: 'MORNING', pin: '2222' };
    await admin.post(`${API}/staff`, { ...base, name: 'Trần Văn Khoa', email: 'khoa@servo.local' });
    const dup = await admin.post(`${API}/staff`, {
      ...base,
      name: 'Người Khác',
      email: 'x@servo.local',
    });
    expect(dup.status).toBe(409);
    expect(dup.body.code).toBe('STAFF_PIN_TAKEN');
  });
});
