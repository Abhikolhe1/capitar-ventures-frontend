import axios from 'axios';

import fallback from 'src/content/disclaimer.json';

export type DisclaimerContent = typeof fallback;
export const disclaimerFallback = fallback;
const origin = (import.meta.env.VITE_CMS_URL || 'http://localhost:3035').replace(/\/$/, '');
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const text = (value: unknown): value is string => typeof value === 'string' && !!value.trim();

export function normalizeDisclaimer(payload: unknown): DisclaimerContent {
  const page = object(object(payload).data);
  if (!text(page.title) || !text(page.introduction) || !text(page.lastUpdated)
    || !/^\d{4}-\d{2}-\d{2}$/.test(page.lastUpdated)
    || !Number.isFinite(Date.parse(page.lastUpdated))
    || new Date(page.lastUpdated).toISOString().slice(0, 10) !== page.lastUpdated
    || !Array.isArray(page.sections) || !page.sections.length)
    throw new Error('Published Disclaimer is unavailable');
  const sections = page.sections.map(value => {
    const section = object(value);
    if (!text(section.heading) || !text(section.body)) throw new Error('Invalid Disclaimer section');
    return { heading: section.heading, body: section.body };
  });
  return { title: page.title, lastUpdated: page.lastUpdated, introduction: page.introduction, sections };
}

export async function fetchDisclaimer(signal?: AbortSignal) {
  const response = await axios.get(`${origin}/api/disclaimer`, { signal, timeout: 5000 });
  return normalizeDisclaimer(response.data);
}
