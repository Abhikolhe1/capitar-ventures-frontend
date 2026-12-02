import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const content = JSON.parse(readFileSync(new URL('../src/content/disclaimer.json', import.meta.url), 'utf8'));

for (const [width, preference] of [[1440, 'no-preference'], [390, 'reduce'], [320, null]] as const) {
  test(`Disclaimer content, footer and links at ${width}px, OS ${preference}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: preference });
    await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
    await page.goto('/disclaimer');
    const article = page.getByRole('article');
    await expect(article.getByRole('heading', { level: 1 })).toHaveText('Disclaimer');
    await expect(article.locator('time')).toHaveText('1 December 2026');
    await expect(article.locator('time')).toHaveAttribute('datetime', '2026-12-01');
    await expect(article).toContainText(content.introduction);
    await expect(article.locator('section')).toHaveCount(11);
    expect(await article.locator('section').evaluateAll(sections => sections.every(section =>
      getComputedStyle(section).paddingBottom === '0px'))).toBe(true);
    for (const section of content.sections) {
      await expect(article.getByRole('heading', { name: section.heading, exact: true })).toBeAttached();
      await expect(article).toContainText(section.body);
    }
    await expect(article.locator('img, video, canvas')).toHaveCount(0);
    await expect(article.getByRole('link', { name: 'corporate@capitar.in' })).toHaveAttribute('href', 'mailto:corporate@capitar.in');
    await expect(article.getByRole('link', { name: 'Regulatory Disclosures page' })).toHaveAttribute('href', '/regulatory-disclosures');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.screenshot({ path: `test-results/disclaimer-${width}.png`, fullPage: true });
    await article.getByRole('link', { name: 'Regulatory Disclosures page' }).click();
    await expect(page).toHaveURL(/\/regulatory-disclosures$/);
    await page.locator('#site-footer').getByRole('link', { name: 'DISCLAIMER', exact: true }).click();
    await expect(page).toHaveURL(/\/disclaimer$/);
    await expect(article.getByRole('heading', { level: 1 })).toHaveText('Disclaimer');
    // Shared legal CSS can be loaded later by navigation; spacing must stay uniform.
    expect(await article.locator('section').evaluateAll(sections => sections.every(section =>
      getComputedStyle(section).paddingBottom === '0px'))).toBe(true);
  });
}

test('published CMS content refreshes, invalid content and outages preserve the last complete document', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
  let response: unknown = { ...content, title: 'CMS Disclaimer', lastUpdated: '2026-12-02',
    sections: [{ heading: 'CMS section', body: 'Edited body.\n\nContact edited@capitar.in.' }] };
  await page.route('**/api/disclaimer', route => route.fulfill({ json: { data: response } }));
  await page.goto('/disclaimer');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('CMS Disclaimer');
  await expect(page.locator('article time')).toHaveText('2 December 2026');
  await expect(page.locator('article section p')).toHaveCount(2);
  await expect(page.locator('article').getByRole('link', { name: 'edited@capitar.in' })).toHaveAttribute('href', 'mailto:edited@capitar.in');
  response = { ...content, title: 'Invalid content', lastUpdated: '2026-02-31' };
  const refresh = async () => {
    const received = page.waitForResponse(r => r.url().endsWith('/api/disclaimer'));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await received;
    await page.waitForTimeout(150);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('CMS Disclaimer');
  };
  await refresh();
  response = { ...content, sections: [] };
  await refresh();
  await page.route('**/api/disclaimer', route => route.fulfill({ status: 503, body: '{}' }));
  await refresh();
});

test('local published Disclaimer API reaches the page', async ({ page, request }) => {
  const response = await request.get('http://127.0.0.1:3035/api/disclaimer');
  expect(response.ok()).toBe(true);
  const { data } = await response.json();
  const received = page.waitForResponse(r => r.url().endsWith('/api/disclaimer'));
  await page.goto('/disclaimer');
  expect((await received).ok()).toBe(true);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(data.title);
  await expect(page.locator('article section')).toHaveCount(data.sections.length);
});
