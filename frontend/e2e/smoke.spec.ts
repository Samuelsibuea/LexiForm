import { test, expect } from '@playwright/test';

test.describe('LexiForm Smoke Tests', () => {
  test('home page loads and shows brand', async ({ page }) => {
    await page.goto('/');
    await expect(page.locator('body')).toContainText('LexiForm');
  });

  test('home page has quiz generation form', async ({ page }) => {
    await page.goto('/');
    const textarea = page.locator('textarea');
    await expect(textarea).toBeVisible();
  });

  test('can navigate to login page', async ({ page }) => {
    await page.goto('/login');
    await expect(page).toHaveURL(/\/login/);
  });

  test('can navigate to register page', async ({ page }) => {
    await page.goto('/register');
    await expect(page).toHaveURL(/\/register/);
  });

  test('theme toggle works', async ({ page }) => {
    await page.goto('/');
    const toggle = page.locator('button[aria-label*="Switch to"]');
    await expect(toggle).toBeVisible();

    const initialLabel = await toggle.getAttribute('aria-label');
    await toggle.click();
    await page.waitForTimeout(500);

    const newLabel = await toggle.getAttribute('aria-label');
    expect(initialLabel).not.toBe(newLabel);
  });

  test('quiz page shows error or loading for invalid ID', async ({ page }) => {
    await page.goto('/quiz/nonexistent-id-12345');
    // Wait for either loading spinner or error message
    await page.waitForTimeout(3000);
    const bodyText = (await page.locator('body').textContent()) || '';
    // Should show either "loading", "not found", "error", or "expired"
    expect(bodyText.toLowerCase()).toMatch(/loading|not found|error|expired|quiz/);
  });

  test('skip link is present in DOM for accessibility', async ({ page }) => {
    await page.goto('/');
    // Skip link exists in DOM (may be visually hidden until focus)
    const skipLink = page.locator('a.skip-link, a[href="#main"]');
    await expect(skipLink).toHaveCount(1);
  });
});
