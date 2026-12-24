/**
 * Meta (Facebook) Pixel helpers.
 * Set VITE_META_PIXEL_ID in Frontend/.env and Vercel env.
 * Same bot skip as GA4. No events on /admin, /login, /register, /change-password.
 */

import { isLikelyBot } from './ga4';

const PIXEL_ID = String(import.meta.env.VITE_META_PIXEL_ID || '').trim();
const SKIP_PREFIXES = ['/admin', '/login', '/register', '/change-password'];
const INITIATE_CHECKOUT_KEY = 'meta_initiate_checkout';

export function shouldSkipMetaPixelPath(pathname = '') {
  return SKIP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function shouldTrackMetaPixel() {
  if (!PIXEL_ID) return false;
  if (typeof window === 'undefined') return false;
  if (isLikelyBot()) return false;
  if (shouldSkipMetaPixelPath(window.location?.pathname || '')) return false;
  return true;
}

function cartFingerprint(items = []) {
  return (Array.isArray(items) ? items : [])
    .map((item) => `${item.id}:${Math.max(1, Number(item.quantity) || 1)}:${item.selected_size || item.selectedSize || ''}`)
    .join('|');
}

function ensureFbq() {
  if (!shouldTrackMetaPixel()) return null;

  if (!window.fbq) {
    // Standard Meta base snippet
    !(function (f, b, e, v, n, t, s) {
      if (f.fbq) return;
      n = f.fbq = function () {
        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
      };
      if (!f._fbq) f._fbq = n;
      n.push = n;
      n.loaded = true;
      n.version = '2.0';
      n.queue = [];
      t = b.createElement(e);
      t.async = true;
      t.src = v;
      s = b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t, s);
    })(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');

    window.fbq('init', PIXEL_ID);
  }

  return window.fbq;
}

export function isMetaPixelEnabled() {
  return Boolean(PIXEL_ID);
}

export function trackPageView() {
  const fbq = ensureFbq();
  if (!fbq) return;
  fbq('track', 'PageView');
}

export function trackViewContent(product) {
  const fbq = ensureFbq();
  if (!fbq || !product) return;
  const price = Number(product.discount_price || product.price) || 0;
  fbq('track', 'ViewContent', {
    content_ids: [String(product.id)],
    content_name: product.name || '',
    content_type: 'product',
    value: price,
    currency: 'USD',
  });
}

export function trackAddToCart(product, quantity = 1) {
  const fbq = ensureFbq();
  if (!fbq || !product) return;
  const unit = Number(product.price) || Number(product.discount_price) || 0;
  const qty = Math.max(1, Number(quantity) || 1);
  fbq('track', 'AddToCart', {
    content_ids: [String(product.id)],
    content_name: product.name || '',
    content_type: 'product',
    contents: [{ id: String(product.id), quantity: qty }],
    value: unit * qty,
    currency: 'USD',
  });
}

export function trackInitiateCheckout(items = [], total = 0) {
  const fbq = ensureFbq();
  if (!fbq) return;
  const list = Array.isArray(items) ? items : [];
  const fingerprint = cartFingerprint(list);
  if (!fingerprint) return;
  try {
    if (sessionStorage.getItem(INITIATE_CHECKOUT_KEY) === fingerprint) return;
    sessionStorage.setItem(INITIATE_CHECKOUT_KEY, fingerprint);
  } catch {
    /* sessionStorage optional; still fire once for this call */
  }
  fbq('track', 'InitiateCheckout', {
    content_ids: list.map((i) => String(i.id)),
    contents: list.map((i) => ({
      id: String(i.id),
      quantity: Math.max(1, Number(i.quantity) || 1),
    })),
    num_items: list.reduce((n, i) => n + (Number(i.quantity) || 1), 0),
    value: Number(total) || 0,
    currency: 'USD',
  });
}

export function trackPurchase({ value = 0, transactionId = '', items = [] } = {}) {
  const fbq = ensureFbq();
  if (!fbq) return;
  const list = Array.isArray(items) ? items : [];
  fbq('track', 'Purchase', {
    content_ids: list.map((i) => String(i.id)),
    contents: list.map((i) => ({
      id: String(i.id),
      quantity: Math.max(1, Number(i.quantity) || 1),
    })),
    value: Number(value) || 0,
    currency: 'USD',
    ...(transactionId ? { order_id: String(transactionId) } : {}),
  });
}
