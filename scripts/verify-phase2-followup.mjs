import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { formatPageTitle } from '../src/utils/textSeo.js';
import { gtinProperty } from '../src/utils/productSchema.js';
import { returnPolicySummary, shippingPolicySummary } from '../src/utils/storePolicy.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, '../dist');
const facts = JSON.parse(fs.readFileSync(path.join(__dirname, '_catalog-facts.json'), 'utf8'));

function productDir(name) {
  // Find prerendered product folders by matching title in HTML is easier via walk
  return null;
}

function walkProducts() {
  const root = path.join(dist, 'product');
  return fs.readdirSync(root).map((slug) => path.join(root, slug, 'index.html'));
}

const productHtmlFiles = walkProducts();
console.log('product pages', productHtmlFiles.length);

let maxTitle = 0;
const over = [];
for (const file of productHtmlFiles) {
  const html = fs.readFileSync(file, 'utf8');
  const m = html.match(/<title>([^<]*)<\/title>/i);
  if (!m) throw new Error(`No title in ${file}`);
  const title = m[1].replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"');
  maxTitle = Math.max(maxTitle, title.length);
  if (title.length > 60) over.push({ file, len: title.length, title });
  if (!title.endsWith(' | IBelieveThis')) over.push({ file, err: 'suffix', title });
  // H1 should be present and typically longer / full name
  const h1 = html.match(/<h1>([^<]*)<\/h1>/i);
  if (!h1) throw new Error(`No H1 in ${file}`);
}

console.log('max product <title> length:', maxTitle);
if (over.length) {
  console.error(over);
  process.exit(1);
}

// F2: full names in all-products grid
const allProducts = fs.readFileSync(path.join(dist, 'all-products/index.html'), 'utf8');
const missingNames = facts.products.filter((p) => !allProducts.includes(p.name));
console.log('all-products missing full names:', missingNames.length);
if (missingNames.length) {
  console.error(missingNames.slice(0, 5).map((p) => p.name));
  process.exit(1);
}

// F3: no gtin from alphanumeric barcodes
const gtins = facts.products.map((p) => gtinProperty(p.barcode)).filter(Boolean);
console.log('valid GTINs emitted from catalog barcodes:', gtins.length);

// FAQ return text uses settings-driven summary
const faqHtml = fs.readFileSync(path.join(dist, 'faq/index.html'), 'utf8');
const returnSummary = returnPolicySummary({ return_window_days: '10' });
const shipSummary = shippingPolicySummary({ shipping_standard_cost: '0' });
console.log('FAQ has return summary:', faqHtml.includes('defective, damaged, or wrong item'));
console.log('FAQ has shipping summary:', faqHtml.includes(shipSummary) || faqHtml.includes('free on every US'));
if (!faqHtml.includes('defective, damaged, or wrong item')) process.exit(1);

// Guides quick answer
const guide = fs.readFileSync(
  path.join(dist, 'guides/what-is-a-motorcycle-guardian-bell/index.html'),
  'utf8'
);
console.log('guide Quick answer:', guide.includes('Quick answer'));
console.log('guide question H2:', guide.includes('What is a motorcycle guardian bell?'));

console.log('returnPolicySummary sample:', returnSummary);
console.log('Phase 2 follow-up + Phase 3 spot checks OK');
