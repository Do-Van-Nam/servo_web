import { expect, type Page, request } from '@playwright/test';
import { API_URL, pickTable } from './api';

export const PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'Servo@12345';
export const ACCOUNTS = {
  admin: process.env.SEED_ADMIN_EMAIL ?? 'admin@servo.local',
  chef: 'tuan@servo.local',
  manager: 'ha@servo.local',
  customer: 'khach@servo.local',
} as const;

/** Signs in through the real login form and waits for the post-login redirect. */
export async function login(page: Page, email: string, next?: string) {
  await page.goto(next ? `/login?next=${encodeURIComponent(next)}` : '/login');
  await page.getByLabel('Email').fill(email);
  await page.getByLabel('Mật khẩu').fill(PASSWORD);
  await page.getByRole('button', { name: 'Đăng nhập', exact: true }).click();
  await expect(page).not.toHaveURL(/\/login/, { timeout: 15_000 });
}

/** Unread count shown on the header bell (0 when the badge is hidden). */
export async function bellCount(page: Page): Promise<number> {
  const label = await page
    .getByRole('button', { name: /^Thông báo, \d+ chưa đọc/ })
    .getAttribute('aria-label');
  return Number(/(\d+)/.exec(label ?? '')?.[1] ?? 0);
}

interface DishPage {
  items: { id: string; inStock: boolean }[];
}

/** Places a dine-in order as a guest at a seeded table (no cookies → no CSRF needed). */
export async function placeQrOrder(): Promise<void> {
  const table = await pickTable();
  const api = await request.newContext({ baseURL: `${API_URL}/` });
  try {
    const dishes = (await (await api.get('menu/dishes?limit=20')).json()) as DishPage;
    const dish = dishes.items.find((d) => d.inStock);
    if (!dish) throw new Error('No in-stock dish to order');
    const res = await api.post(`qr/${table.qrToken}/orders`, {
      data: { lines: [{ dishId: dish.id, qty: 1, notes: [] }] },
    });
    if (!res.ok()) throw new Error(`QR order failed: ${res.status()} ${await res.text()}`);
  } finally {
    await api.dispose();
  }
}
