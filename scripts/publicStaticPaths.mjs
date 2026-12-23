/**
 * Indexable static frontend paths that return HTTP 200 after prerender.
 * Keep in sync with Backend/config/publicStaticPaths.js (sitemap).
 * Terms aliases are 301s and must not appear here.
 */
export const PUBLIC_INDEXABLE_STATIC_PAGES = [
  { path: '/', priority: '1.0', changefreq: 'daily' },
  { path: '/all-products', priority: '0.9', changefreq: 'daily' },
  { path: '/about', priority: '0.6', changefreq: 'monthly' },
  { path: '/contact', priority: '0.5', changefreq: 'monthly' },
  { path: '/faq', priority: '0.7', changefreq: 'monthly' },
  { path: '/size-guide', priority: '0.7', changefreq: 'monthly' },
  // lastmod on /guides = newest guide dateModified (see guides.js)
  {
    path: '/guides',
    priority: '0.7',
    changefreq: 'monthly',
    lastmod: '2026-07-12',
  },
  {
    path: '/guides/what-is-a-motorcycle-guardian-bell',
    priority: '0.6',
    changefreq: 'monthly',
    lastmod: '2026-07-12',
  },
  {
    path: '/guides/how-to-hang-a-guardian-bell',
    priority: '0.6',
    changefreq: 'monthly',
    lastmod: '2026-07-12',
  },
  {
    path: '/guides/how-to-choose-biker-boots',
    priority: '0.6',
    changefreq: 'monthly',
    lastmod: '2026-07-12',
  },
  { path: '/return-policy', priority: '0.5', changefreq: 'monthly' },
  { path: '/privacy-policy', priority: '0.4', changefreq: 'yearly' },
  { path: '/terms-and-conditions', priority: '0.4', changefreq: 'yearly' },
  { path: '/shipping-policy', priority: '0.5', changefreq: 'monthly' },
];

export const PUBLIC_INDEXABLE_STATIC_PATHS = PUBLIC_INDEXABLE_STATIC_PAGES.map((p) => p.path);

/** App.jsx aliases that Vercel 301s to a canonical URL. */
export const TERMS_ALIAS_PATHS = ['/terms-of-service', '/terms', '/terms-and-condition'];
export const REFUND_ALIAS_PATHS = ['/refund-policy'];
export const REDIRECT_ALIAS_PATHS = [...TERMS_ALIAS_PATHS, ...REFUND_ALIAS_PATHS];

/** Valid App.jsx paths that prerender as 200 but stay out of the sitemap. */
export const PUBLIC_NON_INDEXABLE_PRERENDER_PATHS = [
  '/cart',
  '/checkout',
  '/login',
  '/register',
  '/change-password',
  '/admin',
  '/404',
];
