import { getShippingConfig } from './storePolicy.js';

/**
 * Strip HTML, collapse whitespace, and truncate at a sentence or word boundary.
 * Never cuts mid-word.
 */
export function buildMetaDescription(text, { min = 120, max = 155, settings } = {}) {
  let plain = String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const shipping = getShippingConfig(settings || {});
  if ((shipping.alwaysFree || shipping.schemaRate === 0) && plain && !/^free us shipping/i.test(plain)) {
    plain = `Free US shipping. ${plain}`;
  }

  if (!plain) return '';
  if (plain.length <= max) {
    return plain.length >= min || plain.length === plain.length ? plain : plain;
  }

  const window = plain.slice(0, max);
  const sentenceMatch = window.match(/^(.+?[.!?])(?:\s|$)/);
  if (sentenceMatch && sentenceMatch[1].length >= Math.min(min, max - 20)) {
    return sentenceMatch[1].trim();
  }

  const truncated = truncateAtWordBoundary(plain, max);
  return truncated.endsWith('…') ? truncated : `${truncated}…`;
}

/** Truncate to max chars at a word boundary. Adds ellipsis when content was cut. */
export function truncateAtWordBoundary(text, max = 160) {
  const plain = String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
  if (!plain || plain.length <= max) return plain;

  const slice = plain.slice(0, max);
  const lastSpace = slice.lastIndexOf(' ');
  const cut = lastSpace > Math.floor(max * 0.6) ? slice.slice(0, lastSpace) : slice;
  return `${cut.replace(/[.,;:!?-]+$/, '').trim()}…`;
}

/**
 * Build a document title that always ends with " | IBelieveThis".
 * Optional maxLen trims the leading part at a word boundary (H1 stays full).
 */
export function formatPageTitle(title, { siteName = 'IBelieveThis', maxLen } = {}) {
  const suffix = ` | ${siteName}`;
  let head = String(title || '').trim();
  if (!head) return siteName;
  if (head.endsWith(suffix)) head = head.slice(0, -suffix.length).trim();
  if (head.includes(siteName) && head !== siteName) {
    // Already contains brand mid-title — keep as provided once cleaned of bad variants
    head = head.replace(/\s*\|\s*IBelieveThis(?:\s+Motorcycle\s+Gear)?\s*$/i, '').trim();
  }
  if (maxLen && head.length > maxLen) {
    head = truncateAtWordBoundary(head, maxLen).replace(/…$/, '').trim();
  }
  return `${head}${suffix}`;
}

export function productImageAlt(name, index = 0) {
  const base = String(name || 'Product').trim() || 'Product';
  if (!index) return base;
  return `${base} - image ${index + 1}`;
}
