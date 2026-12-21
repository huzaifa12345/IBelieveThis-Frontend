/**
 * Parse product description text into blocks for ProductDescription rendering.
 * Handles newline bullets and inline "Features: - a - b - c" patterns.
 * Does not split ordinary hyphenated words (only " - " / " – " / " • " separators).
 */

const LIST_LABEL_RE =
  /^(Features|Specs|Specifications|Details|Includes|What's included|Whats included|Materials|Care)\s*:/i;
const INLINE_SEP = /\s+[-–•]\s+/;
const LINE_BULLET_RE = /^[-•*]\s+/;

function splitInlineBullets(body) {
  const cleaned = String(body || '')
    .replace(/^[-–•*]\s*/, '')
    .trim();
  if (!cleaned) return [];
  return cleaned
    .split(INLINE_SEP)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * @returns {Array<{ type: 'heading'|'paragraph'|'list', text?: string, items?: string[] }>}
 */
export function parseProductDescription(text) {
  const lines = String(text || '').replace(/\r\n/g, '\n').split('\n');
  const blocks = [];
  let listItems = [];

  const flushList = () => {
    if (!listItems.length) return;
    blocks.push({ type: 'list', items: [...listItems] });
    listItems = [];
  };

  for (const raw of lines) {
    const trimmed = raw.trim();
    if (!trimmed) {
      flushList();
      continue;
    }

    if (LINE_BULLET_RE.test(trimmed)) {
      listItems.push(trimmed.replace(LINE_BULLET_RE, ''));
      continue;
    }

    const labelMatch = trimmed.match(LIST_LABEL_RE);
    if (labelMatch) {
      const afterColon = trimmed.slice(labelMatch[0].length).trim();
      const labelText = `${labelMatch[0].replace(/:\s*$/, '').trim()}:`;
      flushList();
      blocks.push({ type: 'heading', text: labelText });

      if (!afterColon) continue;

      if (INLINE_SEP.test(afterColon) || /^[-–•*]/.test(afterColon)) {
        listItems.push(...splitInlineBullets(afterColon));
        continue;
      }

      blocks.push({ type: 'paragraph', text: afterColon });
      continue;
    }

    flushList();
    if (/:$/.test(trimmed) && trimmed.length < 80 && !/[.!?]./.test(trimmed)) {
      blocks.push({ type: 'heading', text: trimmed });
    } else {
      blocks.push({ type: 'paragraph', text: trimmed });
    }
  }
  flushList();
  return blocks;
}
