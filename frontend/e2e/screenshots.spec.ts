import { test, expect } from '@playwright/test';
import path from 'path';
import fs from 'fs';

const SCREENSHOT_DIR = path.join(__dirname, '../../docs/screenshots');

test.beforeAll(() => {
  fs.mkdirSync(SCREENSHOT_DIR, { recursive: true });
});

test.describe('LexiForm Screenshot Suite', () => {
  test('01 - Home page (light mode)', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'home-light.png'),
      fullPage: true,
    });
    // Brand visible anywhere on page
    await expect(page.locator('body')).toContainText(/lexi/i);
  });

  test('02 - Home page (dark mode)', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // Toggle to dark mode
    const toggle = page.locator('button[aria-label*="Switch to"]');
    if (await toggle.isVisible()) {
      await toggle.click();
      await page.waitForTimeout(500);
    }
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'home-dark.png'),
      fullPage: true,
    });
  });

  test('03 - Login page', async ({ page }) => {
    await page.goto('/login');
    await page.waitForLoadState('networkidle');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'login.png'),
      fullPage: true,
    });
    // Accept both /login and /masuk (Indonesian i18n route)
    await expect(page).toHaveURL(/\/(login|masuk)/);
  });

  test('04 - Register page', async ({ page }) => {
    await page.goto('/register');
    await page.waitForLoadState('networkidle');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'register.png'),
      fullPage: true,
    });
    await expect(page).toHaveURL(/\/register/);
  });

  test('05 - Quiz generation form expanded', async ({ page }) => {
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    // Type in topic field if it exists
    const textarea = page.locator('textarea').first();
    if (await textarea.isVisible()) {
      await textarea.fill('Photosynthesis in plants');
    }
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'home-form-filled.png'),
      fullPage: true,
    });
  });

  test('06 - Quiz player (invalid ID shows error state)', async ({ page }) => {
    await page.goto('/quiz/demo-preview-id');
    await page.waitForTimeout(3000);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'quiz-error-state.png'),
      fullPage: true,
    });
  });

  test('07 - Leaderboard page', async ({ page }) => {
    await page.goto('/leaderboard');
    await page.waitForLoadState('networkidle');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'leaderboard.png'),
      fullPage: true,
    });
    // Screenshot captured regardless of content (leaderboard may 404 if not built yet)
    const bodyText = await page.locator('body').textContent() || '';
    expect(bodyText.length).toBeGreaterThan(0);
  });

  test('08 - Flashcards page (auth redirect or empty state)', async ({ page }) => {
    await page.goto('/flashcards');
    await page.waitForLoadState('networkidle');
    await page.waitForTimeout(1000);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'flashcards.png'),
      fullPage: true,
    });
  });

  test('09 - Share page (invalid token)', async ({ page }) => {
    await page.goto('/share/invalid-token-preview');
    await page.waitForTimeout(2000);
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'share-invalid.png'),
      fullPage: true,
    });
  });

  test('10 - Mobile view (home)', async ({ page }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/');
    await page.waitForLoadState('networkidle');
    await page.screenshot({
      path: path.join(SCREENSHOT_DIR, 'home-mobile.png'),
      fullPage: true,
    });
  });
});
