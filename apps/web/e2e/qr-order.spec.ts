import { expect, test } from '@playwright/test';
import { pickTable, type SeedTable } from './fixtures/api';

let table: SeedTable;

test.beforeAll(async () => {
  table = await pickTable();
});

test.use({ viewport: { width: 400, height: 860 } });

test('QR table: add dishes, note, send round, call staff, ask for the bill', async ({ page }) => {
  await page.goto(`/t/${table.qrToken}`);
  await expect(
    page.getByRole('banner').getByText(new RegExp(`^Bàn ${table.name} ·`)),
  ).toBeVisible();

  const addButtons = page.getByRole('button', { name: /^Thêm / });
  await addButtons.first().click();
  await addButtons.first().click();
  await addButtons.nth(1).click();

  await page.getByRole('button', { name: /Xem giỏ hàng/ }).click();
  const sheet = page.getByRole('dialog', { name: 'Giỏ hàng' });
  await expect(sheet).toBeVisible();
  await sheet.getByRole('button', { name: 'Không cay' }).first().click();
  await sheet.getByRole('button', { name: 'Gửi order' }).click();

  const sentToast = page.getByText(/Đã gửi bếp · #/);
  await expect(sentToast).toBeVisible({ timeout: 15_000 });
  await expect(page.getByRole('heading', { name: /Lượt \d+/ }).first()).toBeVisible();
  await expect(page.getByText(/Ghi chú: Không cay/).first()).toBeVisible();

  // Toasts sit over the bottom action bar; let each one leave before the next tap
  // (Sonner pauses its timer while hovered, so move the pointer off it first).
  await page.mouse.move(0, 0);
  await expect(sentToast).toBeHidden({ timeout: 10_000 });
  await page.getByRole('button', { name: 'Gọi phục vụ' }).click();
  const staffToast = page.getByText(`Đã báo phục vụ đến bàn ${table.name}`);
  await expect(staffToast).toBeVisible();
  await page.mouse.move(0, 0);
  await expect(staffToast).toBeHidden({ timeout: 10_000 });

  await page.getByRole('button', { name: 'Yêu cầu thanh toán' }).click();
  await expect(page.getByText('Đã gửi yêu cầu thanh toán')).toBeVisible();
});

test('unknown QR token shows the invalid-table screen', async ({ page }) => {
  await page.goto('/t/not-a-real-token');
  await expect(page.getByText(/Mã QR không hợp lệ/)).toBeVisible();
});
