import { expect, test } from '@playwright/test';
import { ACCOUNTS, login } from './fixtures/admin';

test('chef can open the kitchen but not management pages', async ({ page }) => {
  await login(page, ACCOUNTS.chef, '/admin/kitchen');
  await expect(page).toHaveURL(/\/admin\/kitchen$/);
  await expect(page.getByRole('heading', { level: 1, name: 'Hàng đợi bếp' })).toBeVisible();

  await page.goto('/admin/menu');
  await expect(page).toHaveURL(/\/forbidden$/);
  await expect(page.getByRole('heading', { name: 'Không có quyền truy cập' })).toBeVisible();
});

test('customer is kept out of the staff area', async ({ page }) => {
  await login(page, ACCOUNTS.customer);
  await page.goto('/admin');
  await expect(page).not.toHaveURL(/\/admin/);
});
