import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { getReturnConfig, getShippingConfig, shippingPolicySummary } from '../src/utils/storePolicy.js';
import { buildProductJsonLd } from '../src/utils/productSchema.js';
import { buildOrganizationSchema } from '../src/utils/organizationSchema.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dist = path.join(__dirname, '../dist');

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

assert(getReturnConfig({}).days === 7, 'fallback return window must be 7');
assert(getShippingConfig({}).handlingDays.max === 3, 'handling max must be 3');
assert(getShippingConfig({}).transitDays == null, 'transit must be unknown');
assert(
  /processed within 3 days/.test(shippingPolicySummary({})),
  'shipping summary must mention processing from handling config'
);
assert(!/\b10 days\b|\b15 days\b/.test(shippingPolicySummary({}) + ''), 'no stale day counts');

const productLd = buildProductJsonLd({
  product: {
    id: 1,
    name: 'Test Bell',
    price: 10,
    stock_quantity: 2,
    sku: 'SECRET',
    barcode: 'T-GL24MX',
    description: 'A bell.',
  },
  settings: { return_window_days: '7', shipping_standard_cost: '0' },
});
assert(!productLd.sku, 'Product JSON-LD must omit sku');
assert(!productLd.gtin8 && !productLd.gtin12 && !productLd.gtin13 && !productLd.gtin14, 'invalid barcode omitted');
assert(!productLd.offers.shippingDetails.deliveryTime.transitTime, 'transitTime omitted');
assert(productLd.offers.shippingDetails.deliveryTime.handlingTime.maxValue === 3, 'handling max 3');
assert(productLd.offers.hasMerchantReturnPolicy.merchantReturnDays === 7, 'return days from config');

const org = buildOrganizationSchema({
  social_etsy: 'https://www.etsy.com/shop/IBelieveThis',
  contact_email: 'owner@example.com',
});
assert(org.description.includes('US-based online store'), 'org description');
assert(org.alternateName === 'ibelievethis.us', 'alternateName');
assert(org.contactPoint?.email === 'owner@example.com', 'email from settings');
assert(!org.address, 'no PostalAddress without structured fields');
assert(
  !buildOrganizationSchema({ contact_address: '123 Example St, City, ST 00000' }).address,
  'must not parse contact_address into PostalAddress'
);
assert(
  !buildOrganizationSchema({ address_city: 'Austin', address_country: 'US' }).address,
  'PostalAddress requires city, region, and country'
);
const orgAddr = buildOrganizationSchema({
  address_city: 'Austin',
  address_region: 'TX',
  address_country: 'US',
  address_street: '100 Congress Ave',
  address_postal_code: '78701',
});
assert(orgAddr.address?.['@type'] === 'PostalAddress', 'PostalAddress when city/region/country set');
assert(orgAddr.address.addressLocality === 'Austin', 'city from address_city');
assert(orgAddr.address.streetAddress === '100 Congress Ave', 'street optional when provided');

const productDir = path.join(dist, 'product');
const productPages = fs.readdirSync(productDir);
assert(productPages.length === 37, `expected 37 product pages, got ${productPages.length}`);

let transitHits = 0;
let skuHits = 0;
for (const slug of productPages) {
  const html = fs.readFileSync(path.join(productDir, slug, 'index.html'), 'utf8');
  if (html.includes('"transitTime"')) transitHits += 1;
  const ld = html.match(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g) || [];
  for (const block of ld) {
    if (/"sku"\s*:/.test(block) || /"gtin1?[0-9]"\s*:/.test(block)) skuHits += 1;
  }
  assert(html.includes('processed within 3 days'), `buy box missing processing copy: ${slug}`);
  assert(!html.includes('SKU:'), `public SKU leaked: ${slug}`);
}
assert(transitHits === 0, `transitTime still in ${transitHits} product pages`);
assert(skuHits === 0, 'sku/gtin leaked in JSON-LD');

const llms = fs.readFileSync(path.join(dist, 'llms.txt'), 'utf8');
const llmsFull = fs.readFileSync(path.join(dist, 'llms-full.txt'), 'utf8');
assert(llms.includes('Terms and Conditions'), 'llms terms name');
assert(llms.includes('/terms-and-conditions'), 'llms canonical terms');
assert(llms.includes('llms-full.txt'), 'llms links full');
assert(llmsFull.includes('processed within 3 days'), 'llms-full shipping');
assert(!/\b10-day\b|\b15-day\b|\b10 days\b|\b15 days\b/.test(llms + llmsFull), 'hardcoded old return days');

const about = fs.readFileSync(path.join(dist, 'about/index.html'), 'utf8');
assert(about.includes('US-based online store for motorcycle gear and guardian bells'), 'about disambiguation');

const faq = fs.readFileSync(path.join(dist, 'faq/index.html'), 'utf8');
assert(faq.includes('processed within 3 days'), 'faq processing');
assert(faq.includes('Contact us first'), 'faq return contact first');

console.log('Phase 4 dist checks OK');
