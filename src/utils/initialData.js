import { productPathSlug } from './seo';

export function readInitialData() {
  if (typeof window === 'undefined') return null;
  const data = window.__INITIAL_DATA__;
  return data && typeof data === 'object' ? data : null;
}

function slugMatches(product, slug) {
  if (!product || !slug) return false;
  const want = String(slug);
  if (String(product.slug || '') === want) return true;
  if (productPathSlug(product) === want) return true;
  if (String(product.id) === want) return true;
  return false;
}

export function readInitialProduct(slug) {
  const data = readInitialData();
  if (data?.type !== 'product' || !data.product) return null;
  return slugMatches(data.product, slug) ? data.product : null;
}

export function readInitialCategory(categorySlug) {
  const data = readInitialData();
  if (data?.type !== 'category' || !data.category) return null;
  const want = String(categorySlug || '');
  const got = String(data.slug || data.category.slug || '');
  if (want && got && want !== got && String(data.category.id) !== want) return null;
  return data;
}

export function clearLcpProductShell() {
  if (typeof document === 'undefined') return;
  document.getElementById('lcp-product-shell')?.remove();
}
