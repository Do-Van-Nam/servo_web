import { AUTH_COOKIES } from '@servo/contracts';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { API, BrowserClient, createTestApp, resetDatabase, skipE2e, type TestApp } from './harness';

const PASSWORD = 'Servo@12345';

describe.skipIf(skipE2e)('auth (e2e)', () => {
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

  const register = async (email = 'guest@servo.local') => {
    const client = new BrowserClient(t.app);
    const res = await client.post(`${API}/auth/register`, {
      name: 'Khách Test',
      email,
      password: PASSWORD,
    });
    return { client, res };
  };

  it('health endpoints live outside the API prefix', async () => {
    await request(t.app.getHttpServer()).get('/health/live').expect(200, { status: 'ok' });
  });

  it('registers, sets httpOnly cookies, sends a verification email and verifies it', async () => {
    const { client, res } = await register();
    expect(res.status).toBe(201);
    expect(res.body.user).toMatchObject({
      email: 'guest@servo.local',
      role: 'CUSTOMER',
      emailVerified: false,
    });
    const cookies = (res.headers['set-cookie'] as unknown as string[]).join('\n');
    expect(cookies).toMatch(new RegExp(`${AUTH_COOKIES.access}=.*HttpOnly`, 'i'));
    expect(cookies).toMatch(
      new RegExp(`${AUTH_COOKIES.refresh}=.*Path=/api/v1/auth.*HttpOnly`, 'i'),
    );

    const mail = await t.mail.waitFor('verify-email', 'guest@servo.local');
    expect(mail?.template).toBe('verify-email');
    const token =
      mail?.template === 'verify-email' ? new URL(mail.props.url).searchParams.get('token') : null;
    await client.post(`${API}/auth/verify-email`, { token }).then((r) => {
      expect(r.status).toBe(200);
    });
    const me = await client.get(`${API}/auth/me`);
    expect(me.body.emailVerified).toBe(true);
  });

  it('rejects duplicate emails and validates input with Problem Details', async () => {
    await register();
    const { res } = await register();
    expect(res.status).toBe(409);
    expect(res.headers['content-type']).toContain('application/problem+json');
    expect(res.body.code).toBe('EMAIL_TAKEN');

    const bad = await new BrowserClient(t.app).post(`${API}/auth/register`, {
      email: 'x',
      password: '1',
    });
    expect(bad.status).toBe(400);
    expect(bad.body.code).toBe('VALIDATION_FAILED');
    expect(bad.body.errors.length).toBeGreaterThan(0);
  });

  it('logs in, rotates the refresh token, and revokes the family on reuse', async () => {
    await register();
    const client = new BrowserClient(t.app);
    const login = await client.post(`${API}/auth/login`, {
      email: 'guest@servo.local',
      password: PASSWORD,
    });
    expect(login.status).toBe(200);
    const firstRefresh = client.cookies.get(AUTH_COOKIES.refresh);

    const rotated = await client.post(`${API}/auth/refresh`);
    expect(rotated.status).toBe(200);
    expect(client.cookies.get(AUTH_COOKIES.refresh)).not.toBe(firstRefresh);

    // Replay the old token from another "device" (body transport, no CSRF needed).
    const replay = await request(t.app.getHttpServer())
      .post(`${API}/auth/refresh`)
      .send({ refreshToken: decodeURIComponent(firstRefresh ?? '') });
    expect(replay.status).toBe(401);
    expect(replay.body.code).toBe('REFRESH_TOKEN_REUSED');

    // The legitimate client's current token died with the family.
    const after = await client.post(`${API}/auth/refresh`);
    expect(after.status).toBe(401);
  });

  it('rejects wrong passwords', async () => {
    await register();
    const res = await new BrowserClient(t.app).post(`${API}/auth/login`, {
      email: 'guest@servo.local',
      password: 'wrong-pass1',
    });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('INVALID_CREDENTIALS');
  });

  it('requires the CSRF header for cookie-authenticated unsafe requests', async () => {
    const { client } = await register();
    const blocked = await client.send(
      'patch',
      `${API}/auth/me`,
      { name: 'Tên Mới' },
      { csrf: false },
    );
    expect(blocked.status).toBe(403);
    expect(blocked.body.code).toBe('CSRF_INVALID');
    const allowed = await client.send('patch', `${API}/auth/me`, { name: 'Tên Mới' });
    expect(allowed.status).toBe(200);
    expect(allowed.body.name).toBe('Tên Mới');
  });

  it('logout revokes the session and clears cookies', async () => {
    const { client } = await register();
    const sessions = await client.get(`${API}/auth/sessions`);
    expect(sessions.body).toHaveLength(1);
    expect(sessions.body[0].current).toBe(true);
    await client.post(`${API}/auth/logout`).then((r) => {
      expect(r.status).toBe(200);
    });
    expect(client.cookies.has(AUTH_COOKIES.access)).toBe(false);
    expect((await client.get(`${API}/auth/me`)).status).toBe(401);
  });

  it('enforces RBAC: customers cannot reach staff management', async () => {
    const { client } = await register();
    const res = await client.get(`${API}/staff`);
    expect(res.status).toBe(403);
    expect(res.body.code).toBe('FORBIDDEN');
    expect((await request(t.app.getHttpServer()).get(`${API}/staff`)).status).toBe(401);
  });

  it('forgot/reset password works and does not leak unknown emails', async () => {
    await register();
    const anon = new BrowserClient(t.app);
    expect(
      (await anon.post(`${API}/auth/forgot-password`, { email: 'nobody@servo.local' })).status,
    ).toBe(200);
    await anon.post(`${API}/auth/forgot-password`, { email: 'guest@servo.local' });
    const mail = await t.mail.waitFor('reset-password', 'guest@servo.local');
    const token =
      mail?.template === 'reset-password'
        ? new URL(mail.props.url).searchParams.get('token')
        : null;
    expect(
      (await anon.post(`${API}/auth/reset-password`, { token, password: 'NewPass123' })).status,
    ).toBe(200);
    const login = await anon.post(`${API}/auth/login`, {
      email: 'guest@servo.local',
      password: 'NewPass123',
    });
    expect(login.status).toBe(200);
  });

  it('staff sign in with a role + PIN and receive tokens in the body', async () => {
    const { uuidv7 } = await import('uuidv7');
    const { Argon2PasswordHasher } = await import('@/core/crypto/password-hasher');
    await t.prisma.user.create({
      data: {
        id: uuidv7(),
        email: 'linh@servo.local',
        name: 'Nguyễn Thị Linh',
        role: 'WAITER',
        pinHash: await new Argon2PasswordHasher().hash('1111'),
      },
    });
    const res = await request(t.app.getHttpServer())
      .post(`${API}/auth/pin-login`)
      .send({ role: 'WAITER', pin: '1111' });
    expect(res.status).toBe(200);
    expect(res.body.accessToken).toBeTypeOf('string');
    const me = await request(t.app.getHttpServer())
      .get(`${API}/auth/me`)
      .set('Authorization', `Bearer ${res.body.accessToken as string}`);
    expect(me.body.email).toBe('linh@servo.local');
  });
});
