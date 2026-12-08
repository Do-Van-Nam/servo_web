import { expect, test } from '@playwright/test';

test('book a table: day, free slot, party size, contact → booking code', async ({ page }) => {
  await page.goto('/book');
  await expect(page.getByRole('heading', { level: 1, name: 'Đặt bàn' })).toBeVisible();

  // Party size first: changing it reloads availability and clears the chosen slot.
  await page.getByRole('button', { name: 'Tăng số lượng' }).first().click();

  // From tomorrow on (full slot grid regardless of the current time), take the first day that
  // still has a free slot: every run books one, so a fixed day eventually fills up.
  const days = page.getByRole('group', { name: 'Ngày' }).getByRole('button');
  const slots = page.getByRole('group', { name: 'Giờ' });
  const freeSlot = slots.locator('button:not([disabled]):not([aria-disabled="true"])').first();
  const dayCount = await days.count();
  for (let i = 1; i < dayCount; i++) {
    await days.nth(i).click();
    await expect(slots).toBeVisible({ timeout: 15_000 });
    if ((await freeSlot.count()) > 0) break;
  }
  await expect(freeSlot).toBeVisible();
  const time = (await freeSlot.textContent())?.trim() ?? '';
  await freeSlot.click();
  await expect(slots.getByRole('button', { name: time })).toHaveAttribute('aria-pressed', 'true');
  await page.getByLabel('Họ tên').fill('Khách Đặt Bàn');
  await page.getByLabel('Số điện thoại').fill('0912345678');

  await page.getByRole('button', { name: 'Xác nhận đặt bàn' }).click();
  await expect(page.getByText('Đã đặt bàn')).toBeVisible({ timeout: 15_000 });
  await expect(page.getByText(/[A-Z0-9]{4,}/).first()).toBeVisible();
});
