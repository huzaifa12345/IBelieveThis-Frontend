/* global process */
/**
 * Optional IndexNow ping. Inactive unless INDEXNOW_KEY is set.
 *
 * POST JSON: { "urls": ["https://www.ibelievethis.us/product/..."] }
 * Env: INDEXNOW_KEY, PUBLIC_SITE_URL (optional)
 */
export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.statusCode = 405;
    res.setHeader('Allow', 'POST');
    res.end('Method Not Allowed');
    return;
  }

  const key = (process.env.INDEXNOW_KEY || '').trim();
  if (!key) {
    res.statusCode = 503;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: 'INDEXNOW_KEY is not configured' }));
    return;
  }

  const site = (process.env.PUBLIC_SITE_URL || 'https://www.ibelievethis.us').replace(/\/$/, '');
  const host = site.replace(/^https?:\/\//, '');
  let body = req.body;
  if (typeof body === 'string') {
    try {
      body = JSON.parse(body);
    } catch {
      body = {};
    }
  }
  const urls = Array.isArray(body?.urls) ? body.urls.filter(Boolean) : [];
  if (!urls.length) {
    res.statusCode = 400;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: 'urls array is required' }));
    return;
  }

  try {
    const upstream = await fetch('https://api.indexnow.org/indexnow', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify({
        host,
        key,
        keyLocation: `${site}/${key}.txt`,
        urlList: urls,
      }),
    });
    const text = await upstream.text();
    res.statusCode = upstream.status;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: upstream.ok, status: upstream.status, body: text.slice(0, 500) }));
  } catch (error) {
    res.statusCode = 502;
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    res.end(JSON.stringify({ ok: false, error: error.message }));
  }
}
