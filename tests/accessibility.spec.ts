import { readFileSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const content = JSON.parse(readFileSync(new URL('../src/content/accessibility.json', import.meta.url), 'utf8'));
const blockText = (node: any): string => typeof node.text === 'string' ? node.text : (node.children || []).map(blockText).join('');

test('legal page titles and descriptions update on reload and footer navigation', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
  const pages = [
    ['/privacy-policy', 'Privacy Policy'],
    ['/regulatory-disclosures', 'Regulatory Disclosures'],
    ['/disclaimer', 'Disclaimer'],
    ['/accessibility', 'Accessibility Statement'],
    ['/404', 'Page Not Found'],
  ];
  const descriptions = new Set<string>();
  for (const [path, title] of pages) {
    await page.goto(path);
    await expect(page).toHaveTitle(`${title} | Capitar Ventures`);
    const description = page.locator('head meta[name="description"]');
    await expect(description).toHaveCount(1);
    descriptions.add(await description.getAttribute('content') || '');
  }
  expect(descriptions.size).toBe(pages.length);
  await page.goto('/');
  await expect(page).toHaveTitle('Capitar Ventures | Venture Debt for Startups in India');
  await page.evaluate(() => { document.documentElement.dataset.navigationCheck = 'same-document'; });
  for (const [label, title] of [['Privacy Policy', 'Privacy Policy'], ['Regulatory Disclosure', 'Regulatory Disclosures'], ['Disclaimer', 'Disclaimer'], ['Accessibility', 'Accessibility Statement']]) {
    await page.locator('#site-footer').getByRole('link', { name: label, exact: false }).click();
    await expect(page).toHaveTitle(`${title} | Capitar Ventures`);
    await expect(page.locator('html')).toHaveAttribute('data-navigation-check', 'same-document');
  }
});

for (const [width, preference] of [[1440, 'no-preference'], [390, 'reduce'], [320, null], [720, null]] as const) {
  test(`Accessibility Statement content and keyboard links at ${width}px, OS ${preference}`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.emulateMedia({ reducedMotion: preference });
    await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
    await page.goto('/accessibility');
    const article = page.getByRole('article');
    await expect(article.getByRole('heading', { level: 1 })).toHaveText('Accessibility Statement');
    await expect(article.locator('time')).toHaveText('1 December 2026');
    await expect(article).toContainText(content.introduction);
    await expect(article.locator('section')).toHaveCount(5);
    for (const section of content.sections) {
      const region = article.getByRole('region', { name: section.heading, exact: true });
      for (const block of section.blocks) await expect(region).toContainText(blockText(block));
    }
    await expect(article.getByRole('list')).toHaveCount(2);
    await expect(article.getByRole('listitem')).toHaveCount(9);
    await expect(article.locator('strong').filter({ hasText: 'Web Content Accessibility Guidelines (WCAG) 2.1, Level AA' })).toHaveCount(1);
    await expect(article.locator('img, video, canvas')).toHaveCount(0);
    const email = article.getByRole('link', { name: 'corporate@capitar.in' });
    const phone = article.getByRole('link', { name: '+91 99208 49878' });
    await expect(email).toHaveAttribute('href', 'mailto:corporate@capitar.in');
    await expect(phone).toHaveAttribute('href', 'tel:+919920849878');
    await email.focus();
    await page.keyboard.press('Tab');
    await expect(phone).toBeFocused();
    await expect(phone).toHaveCSS('outline-style', 'solid');
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    await page.goto('/regulatory-disclosures');
    const footerLink = page.locator('#site-footer').getByRole('link', { name: 'ACCESSIBILITY', exact: true });
    await footerLink.focus();
    await page.keyboard.press('Enter');
    await expect(page).toHaveURL(/\/accessibility$/);
    await expect(article.getByRole('heading', { level: 1 })).toHaveText('Accessibility Statement');
    expect(await article.locator('section').evaluateAll(sections => sections.every(section => getComputedStyle(section).paddingBottom === '0px'))).toBe(true);
    await page.evaluate(() => scrollTo(0, 0));
    await page.waitForTimeout(1000);
    await page.screenshot({ path: `test-results/accessibility-${width}.png`, fullPage: true });
  });
}

test('CMS edits render rich text; invalid dates, unsafe links and failed refreshes retain the last complete page', async ({ page }) => {
  await page.route('**/api/**', route => route.fulfill({ status: 503, body: '{}' }));
  let response: any = { ...structuredClone(content), title: 'CMS Accessibility', lastUpdated: '2026-12-02' };
  response.sections[0].heading = 'CMS standard';
  await page.route('**/api/accessibility', route => route.fulfill({ json: { data: response } }));
  await page.goto('/accessibility');
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('CMS Accessibility');
  await expect(page.getByRole('heading', { name: 'CMS standard', exact: true })).toBeVisible();
  await expect(page.locator('article time')).toHaveText('2 December 2026');
  const refresh = async () => {
    const received = page.waitForResponse(r => r.url().endsWith('/api/accessibility'));
    await page.evaluate(() => window.dispatchEvent(new Event('focus')));
    await received;
    await page.waitForTimeout(150);
    await expect(page.getByRole('heading', { level: 1 })).toHaveText('CMS Accessibility');
  };
  response = { ...content, title: 'Unsafe content', sections: [{ heading: 'Unsafe', blocks: [{ type: 'paragraph', children: [{ type: 'link', url: 'javascript:alert(1)', children: [{ type: 'text', text: 'Unsafe link' }] }] }] }] };
  await refresh();
  await expect(page.locator('article a[href^="javascript:"]')).toHaveCount(0);
  response = { ...content, lastUpdated: '2026-02-31' };
  await refresh();
  response = { ...content, sections: [] };
  await refresh();
  await page.route('**/api/accessibility', route => route.fulfill({ status: 503, body: '{}' }));
  await refresh();
});

test('local published Accessibility API reaches the page', async ({ page, request }) => {
  const response = await request.get('http://127.0.0.1:3035/api/accessibility');
  expect(response.ok()).toBe(true);
  const { data } = await response.json();
  const received = page.waitForResponse(r => r.url().endsWith('/api/accessibility'));
  await page.goto('/accessibility');
  expect((await received).ok()).toBe(true);
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(data.title);
  await expect(page.locator('article section')).toHaveCount(data.sections.length);
});
