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
    return plain;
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

const DANGLING_SEPARATORS = /(?:\s+[-–—|&,;:/]+|\s+and|\s+or|\s+&\s*)$/i;

/**
 * Trim a title head to fit within `max` characters.
 * Prefer cutting before a " - " / " – " / " — " separator, then at a word boundary.
 * Strip dangling separators like " -", "&", ",".
 */
export function trimTitleHead(text, max) {
  let head = String(text || '')
    .replace(/\s+/g, ' ')
    .trim();
  if (!head || head.length <= max) return head;

  // Prefer keeping the portion before the first " - " style separator if it still fits
  const sepMatch = head.match(/^(.+?)\s+[-–—]\s+/);
  if (sepMatch && sepMatch[1].length >= Math.min(12, max) && sepMatch[1].length <= max) {
    head = sepMatch[1].trim();
  }

  if (head.length > max) {
    // Prefer cut just before a " - " that falls inside the budget
    const window = head.slice(0, max + 1);
    const dashIdx = Math.max(
      window.lastIndexOf(' - '),
      window.lastIndexOf(' – '),
      window.lastIndexOf(' — ')
    );
    if (dashIdx >= Math.floor(max * 0.4)) {
      head = head.slice(0, dashIdx).trim();
    } else {
      const slice = head.slice(0, max);
      const lastSpace = slice.lastIndexOf(' ');
      head = (lastSpace > Math.floor(max * 0.5) ? slice.slice(0, lastSpace) : slice).trim();
    }
  }

  while (DANGLING_SEPARATORS.test(head)) {
    head = head.replace(DANGLING_SEPARATORS, '').trim();
  }
  head = head.replace(/[-–—|&,;:/]+$/g, '').trim();

  if (head.length > max) {
    head = head.slice(0, max).replace(/\s+\S*$/, '').replace(DANGLING_SEPARATORS, '').trim();
  }
  return head || String(text || '').slice(0, max).trim();
}

/**
 * Build a document title that always ends with " | IBelieveThis".
 * When maxLen is set (default 60), the FULL title including the suffix must be <= maxLen.
 * The leading part is budgeted to maxLen - suffix.length and trimmed at a word/separator boundary.
 */
export function formatPageTitle(title, { siteName = 'IBelieveThis', maxLen = 60 } = {}) {
  const suffix = ` | ${siteName}`;
  let head = String(title || '').trim();
  if (!head) return siteName.length <= (maxLen || siteName.length) ? siteName : siteName.slice(0, maxLen);

  if (head.endsWith(suffix)) head = head.slice(0, -suffix.length).trim();
  head = head.replace(/\s*\|\s*IBelieveThis(?:\s+Motorcycle\s+Gear)?\s*$/i, '').trim();

  if (maxLen != null) {
    const headBudget = Math.max(1, maxLen - suffix.length);
    if (head.length > headBudget) {
      head = trimTitleHead(head, headBudget);
    }
    // Final safety: never exceed maxLen for the full string
    let full = `${head}${suffix}`;
    if (full.length > maxLen) {
      head = trimTitleHead(head, Math.max(1, maxLen - suffix.length));
      full = `${head}${suffix}`;
      if (full.length > maxLen) {
        return full.slice(0, maxLen);
      }
    }
    return `${head}${suffix}`;
  }

  return `${head}${suffix}`;
}

export function productImageAlt(name, index = 0) {
  const base = String(name || 'Product').trim() || 'Product';
  if (!index) return base;
  return `${base} - image ${index + 1}`;
}
