import { test, expect } from '@playwright/test';

for (const preference of ['reduce', 'no-preference', null] as const) {
  test(`continuous hero wheel handoff, OS ${preference}`, async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.emulateMedia({ reducedMotion: preference });
    await page.addInitScript(() => localStorage.setItem('capitar-motion', 'reduced'));
    await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
    await page.goto('/venture-debt');
    await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
    await page.waitForTimeout(1800);
    await page.evaluate(() => {
      (window as any).chapterWheels = [];
      document.addEventListener('wheel', event => {
        if ((event.target as Element).closest('.vd-chapters')) {
          setTimeout(() => (window as any).chapterWheels.push(event.defaultPrevented), 0);
        }
      }, { passive: true });
    });
    await page.mouse.move(720, 450);
    // Small trackpad-like deltas must stay on Lenis as the bar crosses the cursor.
    for (let i = 0; i < 30; i++) {
      await page.mouse.wheel(0, 40);
      await page.waitForTimeout(80);
    }
    await expect.poll(() => page.evaluate(() => scrollY)).toBeGreaterThan(1100);
    const wheels = await page.evaluate(() => (window as any).chapterWheels as boolean[]);
    expect(wheels.length).toBeGreaterThan(0);
    expect(wheels.every(Boolean)).toBe(true);
    await expect(page.locator('.vd-hero-art')).toHaveCSS('opacity', '0');
    // Larger mouse-wheel deltas must also restore the hero on reverse scrolling.
    for (let i = 0; i < 11; i++) {
      await page.mouse.wheel(0, -120);
      await page.waitForTimeout(80);
    }
    await expect.poll(() => page.evaluate(() => scrollY)).toBeLessThan(2);
    await expect(page.locator('.vd-hero-art')).toHaveCSS('opacity', '1');
  });
}

test('compact chapter bar retains horizontal wheel scrolling', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/venture-debt');
  await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
  const bar = page.locator('.vd-chapters-inner');
  await bar.scrollIntoViewIfNeeded();
  await bar.hover();
  await page.mouse.wheel(300, 0);
  await expect.poll(() => bar.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(390);
});
