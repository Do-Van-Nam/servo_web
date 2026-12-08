import { expect, test } from '@playwright/test';

test('browse menu → add to cart → checkout → live tracking', async ({ page }) => {
  await page.goto('/menu');
  await expect(page.getByRole('heading', { level: 1, name: 'Thực đơn' })).toBeVisible();

  // Category chips filter through ?category=
  const chips = page.getByRole('group', { name: 'Danh mục' }).getByRole('button');
  if ((await chips.count()) > 1) {
    await chips.nth(1).click();
    await expect(page).toHaveURL(/\?category=/);
    await chips.first().click();
  }

  // Add the first two available dishes.
  const addButtons = page.getByRole('button', { name: /^Thêm/ });
  await addButtons.first().click();
  await addButtons.nth(1).click();

  await page.getByRole('button', { name: /Xem giỏ hàng/ }).click();
  await expect(page).toHaveURL(/\/cart$/);

  // Pickup keeps the spec independent of the delivery radius.
  await page.getByRole('radio', { name: 'Tự đến lấy' }).click();
  await page.getByLabel('Họ tên').fill('Khách E2E');
  await page.getByLabel('Số điện thoại').fill('0901234567');
  await page.getByRole('radio', { name: /Thanh toán tại quầy/ }).click();

  const place = page.getByRole('button', { name: 'Đặt món' });
  await place.click();

  await expect(page).toHaveURL(/\/orders\/[A-Z0-9-]+\?token=/, { timeout: 15_000 });
  await expect(page.getByRole('heading', { name: /Đơn #/ })).toBeVisible();
  await expect(page.getByRole('list', { name: 'Tiến độ đơn hàng' })).toBeVisible();

  // The order is remembered for this browser on /orders.
  await page.goto('/orders');
  await expect(page.getByRole('heading', { name: /Đơn #/ })).toBeVisible();
});
