/**
 * Google Analytics 4 — real visitor reports (country, source, pages).
 * Set VITE_GA_MEASUREMENT_ID=G-XXXXXXXX in Frontend/.env and Vercel.
 *
 * Bot filtering:
 * - GA4 property default: "Exclude known bots and spiders" (enable in Admin → Data Settings)
 * - Client: skip headless / webdriver / obvious crawlers; skip /admin
 */

const MEASUREMENT_ID = String(import.meta.env.VITE_GA_MEASUREMENT_ID || '').trim();

const BOT_UA =
  /bot|crawl|spider|slurp|facebookexternalhit|facebot|twitterbot|linkedinbot|whatsapp|telegram|preview|headless|lighthouse|pagespeed|pingdom|gtmetrix|semrush|ahrefs|yandex|baidu|duckduck|bytespider|gptbot|claudebot|anthropic|openai/i;

/** Prefer not to count automation / crawlers as "users". */
export function isLikelyBot() {
  if (typeof navigator === 'undefined') return true;
  if (navigator.webdriver) return true;
  const ua = navigator.userAgent || '';
  if (!ua || BOT_UA.test(ua)) return true;
  return false;
}

function shouldTrack() {
  if (!MEASUREMENT_ID || !MEASUREMENT_ID.startsWith('G-')) return false;
  if (typeof window === 'undefined') return false;
  if (isLikelyBot()) return false;
  const path = window.location?.pathname || '';
  if (path.startsWith('/admin') || path.startsWith('/login')) return false;
  return true;
}

function ensureGtag() {
  if (!shouldTrack()) return null;

  if (!window.dataLayer) window.dataLayer = [];
  if (typeof window.gtag !== 'function') {
    window.gtag = function gtag() {
      window.dataLayer.push(arguments);
    };
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(MEASUREMENT_ID)}`;
    document.head.appendChild(script);
    window.gtag('js', new Date());
    window.gtag('config', MEASUREMENT_ID, {
      send_page_view: false, // SPA: page_view on route change only
      anonymize_ip: true,
    });
  }

  return window.gtag;
}

export function isGa4Enabled() {
  return Boolean(MEASUREMENT_ID && MEASUREMENT_ID.startsWith('G-'));
}

export function gaPageView(path, title) {
  const gtag = ensureGtag();
  if (!gtag) return;
  gtag('event', 'page_view', {
    page_path: path || window.location.pathname + window.location.search,
    page_title: title || document.title,
    page_location: window.location.href,
  });
}

export function gaViewItem(product) {
  const gtag = ensureGtag();
  if (!gtag || !product) return;
  const price = Number(product.discount_price || product.price) || 0;
  gtag('event', 'view_item', {
    currency: 'USD',
    value: price,
    items: [
      {
        item_id: String(product.id),
        item_name: product.name || '',
        price,
        quantity: 1,
      },
    ],
  });
}

export function gaAddToCart(product, quantity = 1) {
  const gtag = ensureGtag();
  if (!gtag || !product) return;
  const unit = Number(product.price) || Number(product.discount_price) || 0;
  const qty = Math.max(1, Number(quantity) || 1);
  gtag('event', 'add_to_cart', {
    currency: 'USD',
    value: unit * qty,
    items: [
      {
        item_id: String(product.id),
        item_name: product.name || '',
        price: unit,
        quantity: qty,
      },
    ],
  });
}

export function gaBeginCheckout(items = [], total = 0) {
  const gtag = ensureGtag();
  if (!gtag) return;
  const list = Array.isArray(items) ? items : [];
  gtag('event', 'begin_checkout', {
    currency: 'USD',
    value: Number(total) || 0,
    items: list.map((i) => ({
      item_id: String(i.id),
      item_name: i.name || '',
      price: Number(i.price) || 0,
      quantity: Math.max(1, Number(i.quantity) || 1),
    })),
  });
}

export function gaPurchase({ value = 0, transactionId = '', items = [] } = {}) {
  const gtag = ensureGtag();
  if (!gtag) return;
  const list = Array.isArray(items) ? items : [];
  gtag('event', 'purchase', {
    transaction_id: transactionId ? String(transactionId) : undefined,
    currency: 'USD',
    value: Number(value) || 0,
    items: list.map((i) => ({
      item_id: String(i.id),
      item_name: i.name || '',
      price: Number(i.price) || 0,
      quantity: Math.max(1, Number(i.quantity) || 1),
    })),
  });
}
