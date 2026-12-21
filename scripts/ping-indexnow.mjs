/**
 * Ping IndexNow for one or more changed URLs.
 * Inactive when INDEXNOW_KEY is empty.
 *
 * Usage:
 *   INDEXNOW_KEY=... node scripts/ping-indexnow.mjs https://www.ibelievethis.us/product/foo
 */
const key = (process.env.INDEXNOW_KEY || process.env.VITE_INDEXNOW_KEY || '').trim();
const site = (process.env.PUBLIC_SITE_URL || process.env.SITE_URL || 'https://www.ibelievethis.us').replace(
  /\/$/,
  ''
);
const urls = process.argv.slice(2).filter(Boolean);

if (!key) {
  console.log('IndexNow inactive: INDEXNOW_KEY is empty.');
  process.exit(0);
}
if (!urls.length) {
  console.error('Pass one or more absolute URLs to ping.');
  process.exit(1);
}

const host = site.replace(/^https?:\/\//, '');
const res = await fetch('https://api.indexnow.org/indexnow', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json; charset=utf-8' },
  body: JSON.stringify({
    host,
    key,
    keyLocation: `${site}/${key}.txt`,
    urlList: urls,
  }),
});
const text = await res.text();
console.log('IndexNow status', res.status, text.slice(0, 300));
process.exit(res.ok ? 0 : 1);
