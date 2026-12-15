import { test, expect } from '@playwright/test';

test.describe('Student journey', () => {
  test('create issue flow', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'alice@student.edu');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await page.goto('/student/report-issue');
    await expect(page.locator('nav[aria-label="Breadcrumb"]')).toContainText('Report Issue');
  });
});
