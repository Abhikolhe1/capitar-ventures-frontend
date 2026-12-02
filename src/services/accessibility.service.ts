import axios from 'axios';

import fallback from 'src/content/accessibility.json';

export type AccessibilityInline = { text: string; bold?: boolean; italic?: boolean; underline?: boolean; strikethrough?: boolean; code?: boolean }
  | { url: string; children: AccessibilityInline[] };
export type AccessibilityBlock = { type: 'paragraph'; children: AccessibilityInline[] }
  | { type: 'list'; format: 'ordered' | 'unordered'; children: { children: AccessibilityInline[] }[] };
export type AccessibilityContent = { title: string; lastUpdated: string; introduction: string; sections: { heading: string; blocks: AccessibilityBlock[] }[] };
const object = (value: unknown): Record<string, unknown> =>
  value && typeof value === 'object' && !Array.isArray(value) ? value as Record<string, unknown> : {};
const text = (value: unknown): value is string => typeof value === 'string' && !!value.trim();
const invalid = (): never => { throw new Error('Invalid Accessibility Statement content'); };

function inline(value: unknown, depth = 0): AccessibilityInline[] {
  if (!Array.isArray(value) || depth > 4) return invalid();
  return value.map(raw => {
    const node = object(raw);
    if (node.type === 'text' && typeof node.text === 'string') return {
      text: node.text, bold: node.bold === true, italic: node.italic === true,
      underline: node.underline === true, strikethrough: node.strikethrough === true, code: node.code === true,
    };
    if (node.type === 'link' && text(node.url)) {
      const url = new URL(node.url, window.location.origin);
      if (!['https:', 'http:', 'mailto:', 'tel:'].includes(url.protocol)) return invalid();
      return { url: url.href, children: inline(node.children, depth + 1) };
    }
    return invalid();
  });
}

export function normalizeAccessibility(payload: unknown): AccessibilityContent {
  const page = object(object(payload).data);
  if (!text(page.title) || !text(page.introduction) || !text(page.lastUpdated)
    || !/^\d{4}-\d{2}-\d{2}$/.test(page.lastUpdated) || !Number.isFinite(Date.parse(page.lastUpdated))
    || new Date(page.lastUpdated).toISOString().slice(0, 10) !== page.lastUpdated
    || !Array.isArray(page.sections) || !page.sections.length) return invalid();
  const sections = page.sections.map(raw => {
    const section = object(raw);
    if (!text(section.heading) || !Array.isArray(section.blocks) || !section.blocks.length) return invalid();
    const blocks = section.blocks.map<AccessibilityBlock>(value => {
      const block = object(value);
      if (block.type === 'paragraph') return { type: 'paragraph', children: inline(block.children) };
      if (block.type === 'list' && ['ordered', 'unordered'].includes(String(block.format)) && Array.isArray(block.children)) return {
        type: 'list', format: block.format as 'ordered' | 'unordered', children: block.children.map(rawItem => {
          const item = object(rawItem);
          if (item.type !== 'list-item') return invalid();
          return { children: inline(item.children) };
        }),
      };
      return invalid();
    });
    return { heading: section.heading, blocks };
  });
  return { title: page.title, lastUpdated: page.lastUpdated, introduction: page.introduction, sections };
}

export const accessibilityFallback = normalizeAccessibility({ data: fallback });
const origin = (import.meta.env.VITE_CMS_URL || 'http://localhost:3035').replace(/\/$/, '');
export async function fetchAccessibility(signal?: AbortSignal) {
  const response = await axios.get(`${origin}/api/accessibility`, { signal, timeout: 5000 });
  return normalizeAccessibility(response.data);
}
