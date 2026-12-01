import { test, expect } from '@playwright/test';
import { readFileSync } from 'node:fs';

const fallback = JSON.parse(readFileSync(new URL('../src/content/homepage.json', import.meta.url), 'utf8'));
const png = readFileSync(new URL('./fixtures/cms-padded-logo.png', import.meta.url));

for (const viewport of [{ width: 1440, height: 900 }, { width: 390, height: 844 }, { width: 1366, height: 600 }]) {
  for (const preference of ['reduce', 'no-preference', null] as const) {
    test(`click-only sections and padded CMS logo at ${viewport.width}, OS ${preference}`, async ({ page }) => {
      await page.setViewportSize(viewport);
      await page.emulateMedia({ reducedMotion: preference });
      await page.addInitScript(() => localStorage.setItem('capitar-motion', 'reduced'));
      await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
      await page.route('**/api/global', route => route.fulfill({ json: { data: {
        ...fallback.global,
        brandLogo: { url: '/test-padded-logo.png' },
        footer: { ...fallback.global.footer, brandLogo: { url: '/test-padded-logo.png' } },
      } } }));
      await page.route('**/test-padded-logo.png', route => route.fulfill({ contentType: 'image/png', body: png }));
      await page.goto('/venture-debt');
      await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false', { timeout: 20000 });
      for (const [grid, buttons] of [['.vd-signals-grid', '.vd-signal button'], ['.vd-process-grid', '.vd-step button']]) {
        await expect(page.locator(grid)).toHaveCSS('position', /static|relative/);
        const choices = page.locator(buttons);
        await choices.nth(1).click();
        await expect(choices.nth(1)).toHaveAttribute('aria-expanded', 'true');
        await page.mouse.wheel(0, 500);
        await page.waitForTimeout(900);
        await page.mouse.wheel(0, -250);
        await page.waitForTimeout(900);
        await expect(choices.nth(1)).toHaveAttribute('aria-expanded', 'true');
        await expect(choices.nth(0)).toHaveAttribute('aria-expanded', 'false');
        await choices.nth(2).focus();
        await page.keyboard.press('Enter');
        await expect(choices.nth(2)).toHaveAttribute('aria-expanded', 'true');
        await expect(page.locator(grid).locator('[aria-expanded="true"]')).toHaveCount(1);
      }
      const description = page.locator('.vd-faq .vd-heading-row > p');
      const layout = await description.evaluate(el => {
        const heading = el.previousElementSibling!.getBoundingClientRect();
        const rect = el.getBoundingClientRect();
        return { below: rect.top >= heading.bottom, width: rect.width, headingWidth: heading.width };
      });
      expect(layout.below).toBe(true);
      expect(layout.width).toBeCloseTo(layout.headingWidth, 0);
      await page.locator('#site-footer').scrollIntoViewIfNeeded();
      const logo = page.locator('[data-footer-brand] img');
      await expect.poll(() => logo.evaluate((img: HTMLImageElement) => img.naturalWidth / img.naturalHeight)).toBeGreaterThan(3.7);
      await expect.poll(() => page.locator('header img').first().evaluate((img: HTMLImageElement) => img.naturalWidth / img.naturalHeight)).toBeGreaterThan(3.7);
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(viewport.width);
      await page.screenshot({ path: `test-results/footer-png-${viewport.width}-${preference}.png` });
    });
  }
}
