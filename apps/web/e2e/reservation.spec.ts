import { expect, test } from '@playwright/test';

test('book a table: day, free slot, party size, contact → booking code', async ({ page }) => {
  await page.goto('/book');
  await expect(page.getByRole('heading', { level: 1, name: 'Đặt bàn' })).toBeVisible();

  // Tomorrow has the full slot grid regardless of the current time.
  await page.getByRole('group', { name: 'Ngày' }).getByRole('button').nth(1).click();

  const slots = page.getByRole('group', { name: 'Giờ' });
  const freeSlot = slots.locator('button:not([aria-disabled="true"])').first();
  await expect(freeSlot).toBeVisible({ timeout: 15_000 });
  await freeSlot.click();
  await expect(freeSlot).toHaveAttribute('aria-pressed', 'true');

  await page.getByRole('button', { name: 'Tăng số lượng' }).first().click();
  await page.getByLabel('Họ tên').fill('Khách Đặt Bàn');
  await page.getByLabel('Số điện thoại').fill('0912345678');

  await page.getByRole('button', { name: 'Xác nhận đặt bàn' }).click();
  await expect(page.getByText('Đã đặt bàn')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/[A-Z0-9]{4,}/).first()).toBeVisible();
});
