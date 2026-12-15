import { test, expect } from '@playwright/test';

test('student login flow', async ({ page }) => {
  await page.goto('/login');
  await expect(page).toHaveTitle(/Smart Campus/);
});
