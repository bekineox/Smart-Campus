import { test, expect } from '@playwright/test';

test.describe('Department journey', () => {
  test('accept and resolve', async ({ page }) => {
    await page.goto('/login');
    await page.goto('/department/dashboard');
    await expect(page).toHaveURL(/department/);
  });
});
