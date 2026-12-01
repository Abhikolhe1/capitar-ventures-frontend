import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const defaults = JSON.parse(readFileSync(new URL('../src/content/regulatory-disclosures.json', import.meta.url), 'utf8'));

for (const [width, preference] of [[1440, 'no-preference'], [390, 'reduce'], [320, null], [768, null]] as const) {
  test(`regulatory content and tables remain readable at ${width}px, OS ${preference}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: preference });
    await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
    await page.goto('/regulatory-disclosures');
    await expect(page.getByRole('heading', { name: defaults.title, exact: true })).toBeVisible();
    await expect(page.locator('main')).toHaveAttribute('aria-busy', 'false');
    const article = page.locator('.regulatory-content');
    await expect(article.locator('img, video, canvas')).toHaveCount(0);
    await expect(article.getByRole('table')).toHaveCount(3);
    const funds = article.getByRole('table', { name: defaults.fundHeading, exact: true });
    await expect(funds.getByRole('row')).toHaveCount(5);
    for (const fund of defaults.funds) {
      const row = funds.getByRole('row').filter({ hasText: fund.name });
      for (const value of Object.values(fund)) await expect(row).toContainText(String(value));
    }
    for (const contact of [...defaults.investorContacts, ...defaults.complianceContacts]) {
      await expect(article.getByRole('link', { name: contact.email, exact: true })).toHaveAttribute('href', `mailto:${contact.email}`);
    }
    await expect(article).toContainText(defaults.registeredOffice);
    await expect(article).toContainText(defaults.complianceDescription);
    await expect(article.locator('ol li')).toHaveCount(3);
    await expect(article).toContainText('within 90 days');
    await expect(article.getByRole('link', { name: defaults.scoresUrl })).toHaveAttribute('href', defaults.scoresUrl);
    await expect(article.getByRole('link', { name: 'https://smartodr.in' })).toHaveAttribute('rel', 'noopener noreferrer');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    if (width < 600) {
      const region = page.locator('.disclosure-table-scroll').first();
      await region.focus();
      await page.keyboard.press('ArrowRight');
      await expect.poll(() => region.evaluate(el => el.scrollLeft)).toBeGreaterThan(0);
      await region.evaluate(el => { el.scrollLeft = 0; (el as HTMLElement).blur(); });
    }
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.waitForTimeout(400);
    await page.screenshot({ path: `test-results/regulatory-${width}-top.png` });
    await page.screenshot({ path: `test-results/regulatory-${width}-full.png`, fullPage: true });
    const footerLink = page.locator('#site-footer').getByRole('link', { name: 'REGULATORY DISCLOSURE', exact: true });
    await expect(footerLink).toHaveAttribute('href', '/regulatory-disclosures');
    await footerLink.click();
    await expect(page).toHaveURL(/\/regulatory-disclosures$/);
  });
}

test('published CMS changes appear, unsafe or partial refreshes preserve the last complete content', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
  let content = structuredClone(defaults);
  content.title = 'CMS Regulatory Disclosures';
  content.funds[0].name = 'Edited fund name';
  content.investorContacts[0].email = 'edited@capitar.in';
  await page.route('**/api/regulatory-disclosure', route => route.fulfill({ json: { data: content } }));
  await page.goto('/regulatory-disclosure');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(content.title);
  await expect(page.getByRole('rowheader', { name: 'Edited fund name', exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'edited@capitar.in' })).toHaveAttribute('href', 'mailto:edited@capitar.in');
  content = { ...content, scoresUrl: 'javascript:alert(1)', title: 'Unsafe response' };
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.waitForTimeout(500);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('CMS Regulatory Disclosures');
  content = { title: 'Incomplete response' };
  await page.evaluate(() => window.dispatchEvent(new Event('focus')));
  await page.waitForTimeout(500);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('CMS Regulatory Disclosures');
});

test('local published backend content reaches the page', async ({ page, request }) => {
  const response = await request.get('http://127.0.0.1:3035/api/regulatory-disclosure');
  expect(response.ok()).toBe(true);
  const { data } = await response.json();
  const publishedResponse = page.waitForResponse(response => response.url().includes('/api/regulatory-disclosure'));
  await page.goto('/regulatory-disclosures');
  expect((await publishedResponse).ok()).toBe(true);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(data.title);
  await expect(page.getByRole('table', { name: data.fundHeading, exact: true }).getByRole('row')).toHaveCount(data.funds.length + 1);
  await expect(page.locator('.regulatory-content img')).toHaveCount(0);
});

