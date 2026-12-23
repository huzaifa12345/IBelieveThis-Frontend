import { formatPageTitle } from '../src/utils/textSeo.js';

const samples = [
  "Men's Leather Motorcycle Gloves - Black Biker Riding Gloves, Soft Shell",
  'American Flag Motorcycle Patch - Embroidered Chopper Biker Patch for Vest',
  "Women's Burgundy Hooded Peacoat - Fleece Winter Coat with Belt",
  'Short Name',
  'Biker Gear & Motorcycle Guardian Bells',
];

let max = 0;
for (const s of samples) {
  const t = formatPageTitle(s, { maxLen: 60 });
  max = Math.max(max, t.length);
  console.log(t.length, JSON.stringify(t));
  if (t.length > 60) throw new Error(`Title too long: ${t}`);
  if (!t.endsWith(' | IBelieveThis')) throw new Error(`Missing suffix: ${t}`);
}
console.log('sample max', max);
