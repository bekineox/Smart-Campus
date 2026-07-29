import { test, expect } from '@playwright/test';

test.describe('Student journey', () => {
  test('create issue flow', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[name="email"]', 'student@test.edu');
    await page.click('button[type="submit"]');
    await page.goto('/student/report-issue');
    await expect(page.locator('h1')).toContainText('Report');
  });
});
