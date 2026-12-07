import { expect, test } from '@playwright/test';

test('login page renders and validates input', async ({ page }) => {
  await page.goto('/login');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await page.getByRole('button', { name: /đăng nhập/i }).click();
  await expect(page.getByRole('alert').first()).toBeVisible();
});

test('protected admin route redirects to login', async ({ page }) => {
  await page.goto('/admin');
  await expect(page).toHaveURL(/\/login\?next=%2Fadmin/);
});
