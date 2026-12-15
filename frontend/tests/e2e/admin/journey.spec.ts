import { test, expect } from '@playwright/test';

test.describe('Admin journey', () => {
  test('view and resolve', async ({ page }) => {
    await page.goto('/login');
    await page.goto('/admin/issues');
    await expect(page.locator('h1')).toContainText('Issues');
  });
});
