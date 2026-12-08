import { expect, test } from '@playwright/test';
import { ACCOUNTS, bellCount, login, placeQrOrder } from './fixtures/admin';

test('a new order bumps the kitchen bell in real time', async ({ page }) => {
  // ORDER_CREATED notifies CHEF + MANAGER.
  const streamOpen = page.waitForResponse((r) => r.url().includes('/notifications/events'), {
    timeout: 20_000,
  });
  await login(page, ACCOUNTS.chef, '/admin/kitchen');
  await expect(page.getByRole('heading', { level: 1, name: 'Hàng đợi bếp' })).toBeVisible();
  const bell = page.getByRole('button', { name: /^Thông báo, \d+ chưa đọc/ });
  await expect(bell).toBeVisible();
  // The SSE stream must be connected before the event fires.
  await streamOpen;
  const before = await bellCount(page);

  await placeQrOrder();

  await expect.poll(() => bellCount(page), { timeout: 15_000 }).toBeGreaterThan(before);
  await expect(page.getByText(/^Đơn mới #/).first()).toBeVisible();
});
