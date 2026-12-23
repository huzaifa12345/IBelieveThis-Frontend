/**
 * Fixture check for ProductDescription inline-list parsing.
 * Uses a real catalog shape: prose + "Features: - a - b - c" (sometimes one line).
 */
import { parseProductDescription } from '../src/utils/parseProductDescription.js';

const INLINE_ONE_LINE = `A bold riding look. These men's black leather and soft shell motorcycle gloves feature textured grip palms.

Features: - Leather and soft shell fabric - Full-finger design - Textured grip-style palms - Adjustable wrist strap`;

const NEWLINE_BULLETS = `Show your American pride and biker spirit.

Features:
- Detailed embroidered finish
- American flag and chopper motorcycle artwork
- Ready for vest or jacket application`;

const HYPHENATED_WORDS = `This mid-ride soft-shell jacket uses weather-ready construction. Not a list.`;

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

{
  const blocks = parseProductDescription(INLINE_ONE_LINE);
  const list = blocks.find((b) => b.type === 'list');
  assert(list, 'inline one-line Features must produce a list');
  assert(list.items.length >= 3, `expected >=3 items, got ${list.items.length}: ${JSON.stringify(list.items)}`);
  assert(
    list.items.some((i) => /Leather and soft shell/i.test(i)),
    'first feature item missing'
  );
  assert(
    !list.items.some((i) => /^Features/i.test(i)),
    'label must not appear as a list item'
  );
  console.log('PASS inline one-line Features →', list.items.length, 'items');
}

{
  const blocks = parseProductDescription(NEWLINE_BULLETS);
  const list = blocks.find((b) => b.type === 'list');
  assert(list && list.items.length === 3, `newline bullets expected 3, got ${JSON.stringify(list)}`);
  console.log('PASS newline Features bullets →', list.items.length, 'items');
}

{
  const blocks = parseProductDescription(HYPHENATED_WORDS);
  const lists = blocks.filter((b) => b.type === 'list');
  assert(lists.length === 0, 'must not split ordinary hyphenated words into a list');
  console.log('PASS hyphenated prose stays paragraph');
}

console.log('ProductDescription fixtures OK');
