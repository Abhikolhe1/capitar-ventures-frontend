import { test, expect } from '@playwright/test';

for (const reducedMotion of ['reduce', 'no-preference'] as const) {
  for (const width of [390, 1440]) {
    test(`reveals respect ${reducedMotion} motion preference at ${width}px`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion });
      await page.setViewportSize({ width, height: 900 });
      await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
      await page.goto('/');
      await expect(page.locator('#main-content')).toHaveAttribute('aria-busy', 'false', { timeout: 15000 });
      await expect(page.locator('[data-entrance="header"]')).toHaveCSS('opacity', '1');
      const marquee = page.getByRole('region', { name: 'Trusted clients' }).locator(':scope > div');
      await expect(marquee).toHaveCSS('animation-name', 'trusted-clients-scroll');
      const value = page.locator('[data-proof-value]').first();
      await expect(value).toHaveCSS('opacity', reducedMotion === 'reduce' ? '1' : '0');
      await expect(value).toHaveCSS('visibility', 'visible');
      await value.scrollIntoViewIfNeeded();
      await expect(value).toHaveCSS('opacity', '1');
      await expect(value).toHaveCSS('filter', 'none');
      const capital = page.locator('[data-capital-card]').first();
      if (reducedMotion === 'reduce') await expect(capital).toHaveCSS('opacity', '1');
      await capital.scrollIntoViewIfNeeded();
      await expect(capital).toHaveCSS('opacity', '1');
      const caseHeader = page.locator('[data-case-header]');
      if (reducedMotion === 'reduce') await expect(caseHeader).toHaveCSS('opacity', '1');
      await caseHeader.scrollIntoViewIfNeeded();
      await expect(caseHeader).toHaveCSS('opacity', '1');
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    });
  }
}

test('keyboard reaches and instantly reveals the homepage case study controls', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.goto('/');
  await expect(page.locator('#main-content')).toHaveAttribute('aria-busy', 'false', { timeout: 15000 });
  const deck = page.locator('[data-case-deck]');
  await expect(deck).toHaveCSS('opacity', '0');
  await expect(deck).toHaveCSS('visibility', 'visible');
  const buttons = await deck.getByRole('button', { name: /^Show .* case study$/ }).all();
  expect(buttons.length).toBeGreaterThan(0);
  const visited = new Set<string>();
  for (let i = 0; i < 100 && visited.size < buttons.length; i += 1) {
    await page.keyboard.press('Tab');
    const label = await page.evaluate(() => document.activeElement?.getAttribute('aria-label') || '');
    if (!/^Show .* case study$/.test(label)) continue;
    visited.add(label);
    await expect(deck).toHaveCSS('opacity', '1');
  }
  expect(visited.size).toBe(buttons.length);
  const team = page.getByRole('button', { name: 'Next team members' });
  await team.focus();
  await expect(team).toHaveCSS('outline-style', 'solid');
  for (const label of ['Copy email', 'Copy phone']) {
    const button = page.getByRole('button', { name: label });
    await button.focus();
    await expect(button).toHaveCSS('outline-style', 'solid');
  }
});

test('changing the OS motion preference immediately reveals offscreen content', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
  await page.goto('/');
  await expect(page.locator('#main-content')).toHaveAttribute('aria-busy', 'false', { timeout: 15000 });
  const deck = page.locator('[data-case-deck]');
  await expect(deck).toHaveCSS('opacity', '0');
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await expect(deck).toHaveCSS('opacity', '1');
  await expect(deck).toHaveCSS('transform', 'none');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect(deck).toHaveCSS('opacity', '0');
});
