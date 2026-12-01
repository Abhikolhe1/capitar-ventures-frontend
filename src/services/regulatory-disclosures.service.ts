import axios from 'axios';

import fallback from 'src/content/regulatory-disclosures.json';

import { safeHref } from './homepage.service';

export type RegulatoryDisclosuresContent = typeof fallback;
export const regulatoryDisclosuresFallback = fallback;
const origin = (import.meta.env.VITE_CMS_URL || 'http://localhost:3035').replace(/\/$/, '');
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value)
    ? value as Record<string, unknown> : {};

export function normalizeRegulatoryDisclosures(payload: unknown): RegulatoryDisclosuresContent {
  const page = object(object(payload).data);
  // Validate the complete document, so partial CMS responses cannot hide required content.
  const result: Record<string, unknown> = {};
  for (const [key, example] of Object.entries(fallback)) {
    const value = page[key];
    if (typeof example === 'string') {
      if (typeof value !== 'string' || !value.trim()) throw new Error(`Missing disclosure field: ${key}`);
      result[key] = value;
    } else {
      if (!Array.isArray(value) || !value.length) throw new Error(`Missing disclosure rows: ${key}`);
      const required = Object.keys(example[0]);
      result[key] = value.map((raw) => {
        const row = object(raw);
        const clean: Record<string, string> = {};
        for (const field of required) {
          if (typeof row[field] !== 'string' || !row[field].trim()) throw new Error(`Invalid disclosure row: ${key}`);
          clean[field] = row[field];
        }
        if (key === 'escalationSteps' && typeof row.url === 'string' && row.url.trim()) {
          clean.url = safeExternalUrl(row.url);
        }
        if (typeof clean.email === 'string' && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clean.email)) {
          throw new Error('Invalid disclosure contact email');
        }
        return clean;
      });
    }
  }
  result.scoresUrl = safeExternalUrl(result.scoresUrl as string);
  return result as RegulatoryDisclosuresContent;
}

function safeExternalUrl(value: string) {
  const href = safeHref(value);
  if (!href || !/^https?:\/\//i.test(href)) throw new Error('Invalid disclosure URL');
  return href;
}

export async function fetchRegulatoryDisclosures(signal?: AbortSignal) {
  const response = await axios.get(`${origin}/api/regulatory-disclosure`, { signal, timeout: 5000 });
  return normalizeRegulatoryDisclosures(response.data);
}
