import { test, expect } from '@playwright/test';

for (const density of [1, 2, 3]) {
  test(`PNG logos use prepared high-quality sizes at ${density}x density`, async ({ browser }) => {
    const context = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: density, reducedMotion: null });
    const page = await context.newPage();
    await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
    await page.goto('/privacy-policy');
    await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
    for (const width of [1440, 390]) {
      await page.setViewportSize({ width, height: 900 });
      await page.locator('#site-footer').scrollIntoViewIfNeeded();
      const logo = page.locator('[data-footer-brand] img');
      await expect(logo).toHaveAttribute('srcset', /4x/);
      const source = await logo.evaluate(async (img: HTMLImageElement) => {
        const decoded = new Image();
        decoded.src = img.currentSrc;
        await decoded.decode();
        return { width: decoded.naturalWidth, ratio: decoded.naturalWidth / decoded.naturalHeight, display: img.width };
      });
      expect(source.width).toBeLessThanOrEqual(488);
      expect(source.width).toBeGreaterThanOrEqual(source.display * density);
      expect(source.ratio).toBeGreaterThan(3.7);
      await expect(logo).toHaveCSS('width', '122px');
      await page.evaluate(() => window.scrollTo(0, 0));
      await expect(page.locator('header')).toHaveCSS('filter', 'none');
      await expect(page.locator('header img').first()).toHaveAttribute('srcset', /4x/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      await page.locator('header img').first().screenshot({ path: `test-results/header-logo-${width}-${density}x.png` });
    }
    await page.goto('/');
    await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
    await expect(page.locator('header img').first()).toHaveCSS('filter', 'brightness(0) invert(1)');
    await context.close();
  });
}

