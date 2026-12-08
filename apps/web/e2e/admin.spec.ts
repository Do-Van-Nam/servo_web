import { expect, test } from '@playwright/test';
import { ACCOUNTS, login } from './fixtures/admin';

test('admin login lands on the dashboard', async ({ page }) => {
  await login(page, ACCOUNTS.admin, '/admin');
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Tổng quan' })).toBeVisible();
  await expect(page.getByText('Doanh thu hôm nay').first()).toBeVisible();
});

test('dish: create, edit, delete with undo', async ({ page }) => {
  const name = `Món E2E ${Date.now().toString(36)}`;
  await login(page, ACCOUNTS.admin, '/admin/menu');
  await expect(page.getByRole('heading', { level: 1, name: 'Quản lý thực đơn' })).toBeVisible();
  // No horizontal page overflow: on mobile it widens the layout viewport and pushes
  // fixed dialogs off-screen (an escaped absolutely-positioned sr-only span did this once).
  await page.waitForLoadState('networkidle');
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth - document.documentElement.clientWidth,
    ),
  ).toBeLessThanOrEqual(0);

  // Create
  await page.getByRole('button', { name: 'Thêm món' }).click();
  const dialog = page.getByRole('dialog', { name: 'Thêm món' });
  await dialog.getByLabel('Tên món (VI)').fill(name);
  await dialog.getByLabel('Tên món (EN)').fill(`${name} EN`);
  await dialog.getByLabel('Giá (đ)').fill('55000');
  await dialog.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText(`Đã thêm món ${name}`)).toBeVisible();

  await page.getByPlaceholder('Tìm theo tên…').fill(name);
  const row = page.getByRole('row').filter({ hasText: name });
  await expect(row).toHaveCount(1);

  // Edit
  await page.getByRole('button', { name: `Sửa ${name}` }).click();
  const edit = page.getByRole('dialog', { name: 'Sửa món' });
  await edit.getByLabel('Giá (đ)').fill('65000');
  await edit.getByRole('button', { name: 'Lưu' }).click();
  await expect(page.getByText(`Đã lưu món ${name}`)).toBeVisible();
  await expect(row).toContainText('65.000');

  // Delete → undo → delete for good
  await page.getByRole('button', { name: `Xóa ${name}` }).click();
  await expect(page.getByText(`Đã xóa ${name}`)).toBeVisible();
  await expect(row).toHaveCount(0);
  await page.getByRole('button', { name: 'Hoàn tác' }).click();
  await expect(page.getByText(`Đã khôi phục ${name}`)).toBeVisible();
  await expect(row).toHaveCount(1);

  await page.getByRole('button', { name: `Xóa ${name}` }).click();
  await expect(row).toHaveCount(0);
});
