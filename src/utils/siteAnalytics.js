/**
 * First-party store analytics (admin Live Analytics).
 * Skips bots / admin — real browser sessions only.
 */

const BOT_UA =
  /bot|crawl|spider|slurp|facebookexternalhit|facebot|twitterbot|linkedinbot|whatsapp|telegram|preview|headless|lighthouse|pagespeed|pingdom|gtmetrix|semrush|ahrefs|yandex|baidu|duckduck|bytespider|gptbot|claudebot|anthropic|openai/i;

const SESSION_KEY = 'ibt_analytics_sid';
const API_BASE = (import.meta.env.VITE_API_URL || '/api').replace(/\/$/, '');

function isLikelyBot() {
  if (typeof navigator === 'undefined') return true;
  if (navigator.webdriver) return true;
  const ua = navigator.userAgent || '';
  if (!ua || BOT_UA.test(ua)) return true;
  return false;
}

function getSessionId() {
  try {
    let id = localStorage.getItem(SESSION_KEY);
    if (!id) {
      id =
        typeof crypto !== 'undefined' && crypto.randomUUID
          ? crypto.randomUUID().replace(/-/g, '')
          : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 14)}`;
      localStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return `tmp_${Date.now()}`;
  }
}

function sendEvent(payload) {
  if (typeof window === 'undefined') return;
  if (isLikelyBot()) return;

  const body = {
    ...payload,
    session_id: getSessionId(),
    webdriver: Boolean(navigator.webdriver),
    is_bot: false,
  };

  const url = `${API_BASE}/analytics/collect`;
  try {
    if (navigator.sendBeacon) {
      const blob = new Blob([JSON.stringify(body)], { type: 'application/json' });
      navigator.sendBeacon(url, blob);
      return;
    }
  } catch {
    /* fall through */
  }

  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
    body: JSON.stringify(body),
    keepalive: true,
    credentials: 'omit',
  }).catch(() => {});
}

let lastSent = { path: '', at: 0 };

export function trackSitePageView(path, title) {
  if (typeof window === 'undefined') return;
  if (isLikelyBot()) return;

  const p = path || window.location.pathname + window.location.search;
  if (p.startsWith('/admin') || p.startsWith('/login')) return;

  const now = Date.now();
  if (lastSent.path === p && now - lastSent.at < 2000) return;
  lastSent = { path: p, at: now };

  sendEvent({
    event_type: 'page_view',
    path: p,
    title: title || document.title,
    referrer: document.referrer || null,
  });
}

/** Product added to cart (abandoned-cart funnel). */
export function trackSiteAddToCart(product, quantity = 1) {
  if (!product) return;
  const id = product.id ?? product.product_id ?? '';
  const name = product.name || product.title || `Product ${id}`;
  const slugOrId = product.slug || product.handle || id;
  const path = slugOrId
    ? `/product/${slugOrId}`
    : window.location?.pathname || '/';

  sendEvent({
    event_type: 'add_to_cart',
    path,
    title: `${name} ×${quantity}`,
    referrer: document.referrer || null,
    product_id: id || null,
  });
}

export function trackSiteBeginCheckout() {
  sendEvent({
    event_type: 'begin_checkout',
    path: '/checkout',
    title: 'Checkout started',
    referrer: document.referrer || null,
  });
}

export function trackSitePurchase({ transactionId = '' } = {}) {
  sendEvent({
    event_type: 'purchase',
    path: '/checkout',
    title: transactionId ? `Order ${transactionId}` : 'Purchase',
    referrer: document.referrer || null,
  });
}
