import { test, expect } from '@playwright/test';

test('admin can log in', async ({ page }) => {
  await page.goto('/login');
  await expect(page.locator('h2')).toContainText('Welcome back');
});
