/**
 * Build-time prerender (Approach A): full VISIBLE crawlable HTML inside #root.
 * React replaces #root on hydrate; bots without JS keep the full content.
 *
 * Env: API_ORIGIN (preferred — same as sitemap), or PRERENDER_API_ORIGIN / VITE_API_URL; SITE_URL
 */
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { buildSiteFaqs, faqsForCategory, toFaqPageSchema } from '../src/content/faqs.js';
import { categoryIntro } from '../src/content/categoryIntros.js';
import { GUIDES } from '../src/content/guides.js';
import {
  aboutPageHtml,
  contactPageHtml,
  privacyPolicyHtml,
  returnPolicyHtml,
  shippingPolicyHtml,
  sizeGuideHtml,
  termsPolicyHtml,
} from '../src/content/prerenderPageBodies.js';
import { deferMainStylesheets } from './deferMainCss.mjs';
import {
  cardImage,
  cardSrcSet,
  galleryImage,
  galleryMobileImage,
  galleryPreloadAttrs,
  heroImage,
  heroPreloadAttrs,
  ogShareImage,
  PRODUCT_CARD_SIZES,
  PRODUCT_GALLERY_MOBILE_WIDTH,
  PRODUCT_GALLERY_SRC_WIDTH,
} from '../src/utils/cloudinary.js';
import { buildProductJsonLd, cleanPlainText } from '../src/utils/productSchema.js';
import { buildMetaDescription, formatPageTitle, productImageAlt, truncateAtWordBoundary } from '../src/utils/textSeo.js';
import { getReturnConfig, returnPolicySummary, shippingPolicySummary } from '../src/utils/storePolicy.js';
import { etsyShopRatingText, parseEtsyTrust } from '../src/utils/etsyTrust.js';
import { buildOrganizationSchema } from '../src/utils/organizationSchema.js';
import { buildLlmsFullTxt, buildLlmsTxt } from '../src/content/llms.js';
import {
  PUBLIC_INDEXABLE_STATIC_PATHS,
  PUBLIC_NON_INDEXABLE_PRERENDER_PATHS,
  REDIRECT_ALIAS_PATHS,
} from './publicStaticPaths.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const distDir = path.resolve(__dirname, '../dist');
const SITE = (process.env.SITE_URL || 'https://www.ibelievethis.us').replace(/\/$/, '');
const API_ORIGIN = (
  process.env.API_ORIGIN ||
  process.env.PRERENDER_API_ORIGIN ||
  process.env.VITE_API_URL ||
  ''
)
  .replace(/\/api\/?$/, '')
  .replace(/\/$/, '');
const ETSY = 'https://www.etsy.com/shop/IBelieveThis';

const slugify = (value) =>
  String(value || '')
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .replace(/-{2,}/g, '-')
    .slice(0, 120) || 'item';

const productSlug = (p) => p.slug || `${slugify(p.name)}-${p.id}`;
const categorySlug = (c) => c.slug || slugify(c.name) || String(c.id);

const escapeHtml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const stripText = (s, max = 5000) => cleanPlainText(s, max);
const BING_TOKEN = (process.env.BING_VERIFICATION_TOKEN || process.env.VITE_BING_VERIFICATION_TOKEN || '').trim();
const INDEXNOW_KEY = (process.env.INDEXNOW_KEY || process.env.VITE_INDEXNOW_KEY || '').trim();

const ALLOW_EMPTY_PRERENDER = process.env.ALLOW_EMPTY_PRERENDER === '1';
const FETCH_ATTEMPTS = 5;
const FETCH_TIMEOUT_MS = 30000;
const API_ENV_HINT = 'Set API_ORIGIN, PRERENDER_API_ORIGIN, or VITE_API_URL.';

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchJson(url) {
  let lastError;
  for (let attempt = 1; attempt <= FETCH_ATTEMPTS; attempt += 1) {
    try {
      const res = await fetch(url, {
        headers: { Accept: 'application/json' },
        signal: AbortSignal.timeout(FETCH_TIMEOUT_MS),
      });
      if (!res.ok) throw new Error(`${res.status} ${url}`);
      return await res.json();
    } catch (error) {
      lastError = error;
      if (attempt === FETCH_ATTEMPTS) break;
      const delayMs = 1000 * 2 ** (attempt - 1);
      console.warn(
        `API fetch attempt ${attempt}/${FETCH_ATTEMPTS} failed for ${url}: ${error.message}. Retrying in ${delayMs}ms.`
      );
      await sleep(delayMs);
    }
  }
  throw lastError;
}

function flattenSettings(settingsRes, shippingRes) {
  const grouped = settingsRes?.data || settingsRes || {};
  const flat = {};
  Object.values(grouped).forEach((list) => {
    if (!Array.isArray(list)) return;
    list.forEach((row) => {
      if (row?.key) flat[row.key] = row.value ?? '';
    });
  });
  if (shippingRes?.shipping) {
    flat.shipping_standard_cost = String(shippingRes.shipping.standard_cost ?? '');
    flat.shipping_free_threshold = String(shippingRes.shipping.free_threshold ?? '');
    flat.shipping_standard_label = shippingRes.shipping.label || flat.shipping_standard_label || '';
    if (shippingRes.shipping.tax_rate_percent != null) {
      flat.tax_rate_percent = String(shippingRes.shipping.tax_rate_percent);
    }
  }
  return flat;
}

function failPrerender(message) {
  console.error(message);
  process.exit(1);
}

async function fetchAllProducts(apiBase) {
  const products = [];
  let page = 1;
  let pages = 1;
  do {
    const data = await fetchJson(`${apiBase}/api/products?page=${page}&limit=100`);
    products.push(...(data.products || []));
    pages = data.pagination?.pages || 1;
    page += 1;
  } while (page <= pages);
  return products;
}

function jsonForScript(value) {
  return JSON.stringify(value).replace(/</g, '\\u003c');
}

function publicProductPayload(product) {
  if (!product || typeof product !== 'object') return null;
  const plain = { ...product };
  delete plain.sku;
  delete plain.barcode;
  return plain;
}

function newestFirst(list) {
  return [...list].sort((a, b) => {
    const tb = new Date(b.created_at || 0).getTime();
    const ta = new Date(a.created_at || 0).getTime();
    if (tb !== ta) return tb - ta;
    return Number(b.id || 0) - Number(a.id || 0);
  });
}

function productGalleryImgHtml(src, alt, { lcp = false } = {}) {
  const href = galleryImage(src, PRODUCT_GALLERY_SRC_WIDTH) || src;
  if (!lcp) {
    return `<img src="${escapeHtml(href)}" alt="${escapeHtml(alt)}" width="800" height="800" loading="lazy" decoding="async" />`;
  }
  const mobileHref = galleryMobileImage(src) || href;
  return `<img src="${escapeHtml(mobileHref)}" alt="${escapeHtml(alt)}" width="${PRODUCT_GALLERY_MOBILE_WIDTH}" height="${PRODUCT_GALLERY_MOBILE_WIDTH}" fetchpriority="high" loading="eager" decoding="async" />`;
}

function productCardImgHtml(src, alt, { lcp = false } = {}) {
  const href = cardImage(src) || src;
  const srcset = cardSrcSet(src);
  const srcsetAttr = srcset ? ` srcset="${escapeHtml(srcset)}"` : '';
  const priority = lcp
    ? ' fetchpriority="high" loading="eager"'
    : ' loading="lazy"';
  return `<img src="${escapeHtml(href)}"${srcsetAttr} sizes="${escapeHtml(PRODUCT_CARD_SIZES)}" alt="${escapeHtml(alt)}" width="300" height="300"${priority} decoding="async" />`;
}

function imagePreloadTag(preload) {
  if (!preload?.href) return '';
  const srcset = preload.imagesrcset
    ? ` imagesrcset="${escapeHtml(preload.imagesrcset)}"`
    : '';
  const sizes = preload.imagesizes
    ? ` imagesizes="${escapeHtml(preload.imagesizes)}"`
    : '';
  return `<link rel="preload" as="image" href="${escapeHtml(preload.href)}"${srcset}${sizes} fetchpriority="high" />`;
}

function injectHead(html, { title, description, path: pagePath, image, jsonLd, type = 'website', heroPreload, heroBootstrap, imagePreload, initialData, noindex = false, titleMaxLen } = {}) {
  const url = `${SITE}${pagePath}`;
  const rawImg = image || `${SITE}/og-image.jpg`;
  const img = ogShareImage(rawImg) || rawImg;
  const safeTitle = escapeHtml(formatPageTitle(title, { maxLen: titleMaxLen }));
  const safeDesc = escapeHtml(description);
  let out = html;
  // Idempotent: strip prior prerender hero tags if build re-ran on dirty dist
  out = out.replace(/<link\s+rel="preload"\s+as="image"(?![^>]*href="\/IBelieveThis\.png")[^>]*>\s*/gi, '');
  out = out.replace(/<script>\s*window\.__HERO_BOOTSTRAP__\s*=[\s\S]*?<\/script>\s*/gi, '');
  out = out.replace(/<script>\s*window\.__INITIAL_DATA__\s*=[\s\S]*?<\/script>\s*/gi, '');
  out = out.replace(/<div id="lcp-hero-shell"[\s\S]*?<\/div>\s*/i, '');
  out = out.replace(/<!-- LCP_PAGE_SHELL -->[\s\S]*?<!-- \/LCP_PAGE_SHELL -->\s*/gi, '');
  out = out.replace(/<!-- LCP_PRODUCT_SHELL -->[\s\S]*?<!-- \/LCP_PRODUCT_SHELL -->\s*/gi, '');
  out = out.replace(/<div id="lcp-page-shell"[\s\S]*?<\/div>\s*/i, '');
  out = out.replace(/<div id="lcp-product-shell"[\s\S]*?<\/div>\s*/i, '');
  out = out.replace(/<html[^>]*>/i, '<html lang="en-US">');
  out = out.replace(/<meta name="geo\.region"[^>]*>\s*/gi, '');
  out = out.replace(/<meta name="geo\.placename"[^>]*>\s*/gi, '');
  out = out.replace(/<title>[^<]*<\/title>/i, `<title>${safeTitle}</title>`);
  out = out.replace(
    /<meta name="description" content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${safeDesc}" />`
  );
  out = out.replace(
    /<meta name="robots" content="[^"]*"\s*\/?>/i,
    `<meta name="robots" content="${noindex ? 'noindex, nofollow' : 'index, follow, max-image-preview:large'}" />`
  );
  out = out.replace(/<link rel="canonical" href="[^"]*"\s*\/?>/i, `<link rel="canonical" href="${url}" />`);
  out = out.replace(/<meta property="og:url" content="[^"]*"\s*\/?>/i, `<meta property="og:url" content="${url}" />`);
  out = out.replace(/<meta property="og:title" content="[^"]*"\s*\/?>/i, `<meta property="og:title" content="${safeTitle}" />`);
  out = out.replace(
    /<meta property="og:description" content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${safeDesc}" />`
  );
  out = out.replace(/<meta property="og:image" content="[^"]*"\s*\/?>/i, `<meta property="og:image" content="${escapeHtml(img)}" />`);
  out = out.replace(/<meta property="og:image:width" content="[^"]*"\s*\/?>/i, `<meta property="og:image:width" content="1200" />`);
  out = out.replace(/<meta property="og:image:height" content="[^"]*"\s*\/?>/i, `<meta property="og:image:height" content="630" />`);
  out = out.replace(/<meta property="og:type" content="[^"]*"\s*\/?>/i, `<meta property="og:type" content="${type}" />`);
  out = out.replace(/<meta name="twitter:title" content="[^"]*"\s*\/?>/i, `<meta name="twitter:title" content="${safeTitle}" />`);
  out = out.replace(
    /<meta name="twitter:description" content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${safeDesc}" />`
  );
  out = out.replace(/<meta name="twitter:image" content="[^"]*"\s*\/?>/i, `<meta name="twitter:image" content="${escapeHtml(img)}" />`);
  if (BING_TOKEN) {
    if (/name="msvalidate\.01"/.test(out)) {
      out = out.replace(
        /<meta name="msvalidate\.01" content="[^"]*"\s*\/?>/i,
        `<meta name="msvalidate.01" content="${escapeHtml(BING_TOKEN)}" />`
      );
    } else {
      out = out.replace(
        '</head>',
        `  <meta name="msvalidate.01" content="${escapeHtml(BING_TOKEN)}" />\n  </head>`
      );
    }
  }

  // Home hero stays a single-URL preload. Product/category LCP uses imagesrcset + imagesizes
  // matching the gallery/card <img> exactly.
  const bootstrapTag = heroBootstrap?.image
    ? `<script>window.__HERO_BOOTSTRAP__=${JSON.stringify({
        image: heroBootstrap.image,
        title: heroBootstrap.title || '',
        description: heroBootstrap.description || '',
      })};</script>`
    : '';
  const initialDataTag = initialData
    ? `<script>window.__INITIAL_DATA__=${jsonForScript(initialData)};</script>`
    : '';

  if (out.includes('<!-- HERO_PRELOAD -->')) {
    out = out.replace('<!-- HERO_PRELOAD -->', heroPreload?.href ? imagePreloadTag(heroPreload) : '');
  } else if (heroPreload?.href) {
    out = out.replace('</head>', `  ${imagePreloadTag(heroPreload)}\n  </head>`);
  }
  if (out.includes('<!-- PRODUCT_PRELOAD -->')) {
    out = out.replace('<!-- PRODUCT_PRELOAD -->', imagePreload?.href ? imagePreloadTag(imagePreload) : '');
  } else if (imagePreload?.href) {
    out = out.replace('</head>', `  ${imagePreloadTag(imagePreload)}\n  </head>`);
  }
  if (out.includes('<!-- HERO_BOOTSTRAP -->')) {
    out = out.replace('<!-- HERO_BOOTSTRAP -->', bootstrapTag);
  } else if (bootstrapTag) {
    out = out.replace('</head>', `  ${bootstrapTag}\n  </head>`);
  }
  if (out.includes('<!-- INITIAL_DATA -->')) {
    out = out.replace('<!-- INITIAL_DATA -->', initialDataTag);
  } else if (initialDataTag) {
    out = out.replace('</head>', `  ${initialDataTag}\n  </head>`);
  }
  out = out
    .replace(/<!-- HERO_PRELOAD -->\s*/g, '')
    .replace(/<!-- PRODUCT_PRELOAD -->\s*/g, '')
    .replace(/<!-- HERO_BOOTSTRAP -->\s*/g, '')
    .replace(/<!-- INITIAL_DATA -->\s*/g, '');

  const blocks = Array.isArray(jsonLd) ? jsonLd : jsonLd ? [jsonLd] : [];
  if (blocks.length) {
    const ld = blocks
      .map(
        (b, i) =>
          `<script type="application/ld+json" id="prerender-jsonld-${i}">${JSON.stringify(b)}</script>`
      )
      .join('\n  ');
    out = out.replace('</head>', `  ${ld}\n  </head>`);
  }
  return out;
}

function writeRoute(relPath, html) {
  const clean = relPath.replace(/^\//, '').replace(/\/$/, '');
  const dir = clean ? path.join(distDir, clean) : distDir;
  fs.mkdirSync(dir, { recursive: true });
  const file = clean ? path.join(dir, 'index.html') : path.join(distDir, 'index.html');
  fs.writeFileSync(file, deferMainStylesheets(html), 'utf8');
  console.log('  ✓', clean ? `/${clean}/` : '/');
}

/** Visible crawlable HTML inside #root (not hidden). React replaces on hydrate. */
function withSeoBody(html, inner) {
  const block = `<div class="seo-ssg" id="seo-prerender">
<nav aria-label="Breadcrumb"><a href="${SITE}/">Home</a></nav>
${inner}
</div>`;
  return html.replace('<div id="root"></div>', `<div id="root">${block}</div>`);
}

const PUBLIC_BOOT_SETTING_KEYS = [
  'contact_email',
  'contact_phone',
  'contact_address',
  'business_hours',
  'reply_time',
  'service_area',
  'social_etsy',
  'social_pinterest',
  'social_facebook',
  'social_instagram',
  'etsy_rating',
  'etsy_review_count',
  'etsy_selling_history',
  'return_window_days',
  'return_shipping_rule',
  'return_shipping_fees_amount',
  'shipping_standard_cost',
  'shipping_free_threshold',
  'shipping_standard_label',
  'tax_rate_percent',
];

function publicSettingsPayload(settings) {
  const out = {};
  PUBLIC_BOOT_SETTING_KEYS.forEach((key) => {
    const value = settings?.[key];
    if (value == null || value === '') return;
    const text = String(value);
    if (text.startsWith('data:')) return;
    out[key] = text;
  });
  return out;
}

function withPublicInitialData(initialData, settings) {
  const boot = publicSettingsPayload(settings);
  if (initialData?.type === 'policy' && initialData.key && initialData.body) {
    boot[initialData.key] = String(initialData.body);
  }
  return {
    ...(initialData || {}),
    settings: boot,
  };
}

/**
 * Visible page overlay OUTSIDE #root so React.createRoot does not destroy first paint.
 * Removed after the active route mounts (useClearLcpPageShell).
 */
const LCP_CATALOG_SHELL_CSS = `#lcp-page-shell.lcp-catalog .lcp-catalog-filter{height:75px;min-height:75px;border-bottom:1px solid rgba(255,255,255,.08);background:#0e0d0a}
#lcp-page-shell.lcp-catalog .lcp-catalog-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;padding:15px 10px;margin:0;background:#0e0d0a}
#lcp-page-shell.lcp-catalog .lcp-catalog-card{background:#fff;border-radius:16px;padding:10px;min-height:400px;box-sizing:border-box}
#lcp-page-shell.lcp-catalog .lcp-catalog-card img,#lcp-page-shell.lcp-catalog .lcp-catalog-ph{width:100%;height:250px;object-fit:cover;display:block;border-radius:12px;background:#f8fafc}
#lcp-page-shell.lcp-catalog .lcp-catalog-name{display:-webkit-box;-webkit-box-orient:vertical;-webkit-line-clamp:2;line-clamp:2;overflow:hidden;margin:12px 0 4px;min-height:2.4em;font-size:.85rem;line-height:1.3;font-weight:600;color:#1c1c1e;text-align:center}
#lcp-page-shell.lcp-catalog .lcp-catalog-price{display:block;margin:0;font-size:1rem;font-weight:700;color:#1c1c1e;text-align:center}
#lcp-page-shell.lcp-catalog .lcp-catalog-buy{display:block;margin-top:6px;height:34px}
@media (min-width:768px){#lcp-page-shell.lcp-catalog .lcp-catalog-grid{grid-template-columns:repeat(3,minmax(0,1fr));gap:25px;padding:48px 24px;max-width:min(1680px,90vw);margin:0 auto}#lcp-page-shell.lcp-catalog .lcp-catalog-card{border-radius:24px;padding:15px;min-height:520px}#lcp-page-shell.lcp-catalog .lcp-catalog-card img,#lcp-page-shell.lcp-catalog .lcp-catalog-ph{height:350px;border-radius:20px}#lcp-page-shell.lcp-catalog .lcp-catalog-name{font-size:1rem;margin:20px 0 10px}}
@media (max-width:390px){#lcp-page-shell.lcp-catalog .lcp-catalog-name{font-size:.75rem}}`;

function catalogShellHtml(products) {
  const cards = (products || [])
    .slice(0, 12)
    .map((p, i) => {
      const img = (Array.isArray(p.images) && p.images[0]) || p.image_url || '';
      const price = p.discount_price || p.price || '';
      const media = i === 0
        ? productCardImgHtml(img, productImageAlt(p.name, 0), { lcp: true })
        : '<span class="lcp-catalog-ph" aria-hidden="true"></span>';
      return `<article class="lcp-catalog-card">${media}<span class="lcp-catalog-name">${escapeHtml(p.name || '')}</span>${price ? `<span class="lcp-catalog-price">$${escapeHtml(String(price))}</span>` : ''}<span class="lcp-catalog-buy" aria-hidden="true"></span></article>`;
    })
    .join('');
  return `<div class="lcp-catalog-filter" aria-hidden="true"></div><div class="lcp-catalog-grid">${cards}</div>`;
}

function injectLcpPageShell(html, inner, { catalog = false, bannerPriority = 'high' } = {}) {
  const body = catalog
    ? inner
    : `<div class="lcp-page-inner seo-ssg">
${inner}
</div>`;
  const shell = `<!-- LCP_PAGE_SHELL -->
<div id="lcp-page-shell"${catalog ? ' class="lcp-catalog"' : ''}>
<style>
#lcp-page-shell,#lcp-page-shell *{box-sizing:border-box}
#lcp-page-shell{position:fixed;inset:0;width:100%;max-width:100vw;z-index:2147482000;overflow:auto;margin:0;padding:0;background:#0e0d0a;color:#e2e8f0;font-family:Inter,system-ui,sans-serif}
#lcp-page-shell .lcp-page-bar{position:relative;min-height:154px;padding:24px 0;border-bottom:1px solid rgba(43,108,176,.25);display:flex;align-items:center;justify-content:center;background:#0d0d0d;overflow:hidden}
#lcp-page-shell .lcp-page-bar .lcp-page-banner{position:absolute;inset:0;width:100%;height:100%;max-width:none;max-height:none;object-fit:cover;display:block;z-index:0}
#lcp-page-shell .lcp-page-bar img:not(.lcp-page-banner){position:relative;z-index:1;height:auto;width:auto;max-height:105px;max-width:min(470px,calc(100vw - 24px));object-fit:contain;display:block}
#lcp-page-shell .lcp-page-inner{width:100%;max-width:960px;margin:0 auto;padding:1.75rem 1rem 3rem;line-height:1.65}
#lcp-page-shell a{color:#5b9bd5;text-decoration:none}
#lcp-page-shell h1{font-size:clamp(1.5rem,3vw,2rem);margin:.75rem 0 1rem;color:#f8fafc;font-weight:700}
#lcp-page-shell h2{font-size:1.2rem;margin:1.25rem 0 .5rem;color:#f1f5f9;font-weight:700}
#lcp-page-shell p{font-size:1rem;line-height:1.65;margin:0 0 1rem;color:#cbd5e1}
#lcp-page-shell ul,#lcp-page-shell ol{margin:0 0 1rem;padding-left:1.25rem}
#lcp-page-shell li{margin:0 0 .35rem}
#lcp-page-shell nav{margin:0 0 .85rem;font-size:.95rem}
#lcp-page-shell figure{margin:1rem 0;max-width:100%}
#lcp-page-shell figure img{width:100%;height:auto;max-width:100%;aspect-ratio:1/1;object-fit:contain;display:block}
#lcp-page-shell strong{color:#f8fafc}
#lcp-page-shell pre,#lcp-page-shell pre.policy-pre{white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;font:inherit;line-height:1.65;margin:0 0 1rem;color:#e2e8f0;max-width:100%}
#lcp-page-shell img{max-width:100%;height:auto}
#lcp-page-shell .product-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px;list-style:none;padding:0;margin:1rem 0 0}
#lcp-page-shell .product-grid img{width:100%;aspect-ratio:1;object-fit:cover;display:block}
${catalog ? LCP_CATALOG_SHELL_CSS : ''}
@media (max-width:390px){#lcp-page-shell .lcp-page-bar{min-height:92px;padding:14px 0}#lcp-page-shell .lcp-page-bar img:not(.lcp-page-banner){max-height:64px;max-width:min(220px,62vw)}}
</style>
<div class="lcp-page-bar"><img class="lcp-page-banner" src="/banner5.avif" width="412" height="153" alt="" fetchpriority="${bannerPriority === 'low' ? 'low' : 'high'}" decoding="async" /><img src="/IBelieveThis.png" width="640" height="143" alt="IBelieveThis" decoding="async"${bannerPriority === 'low' ? ' fetchpriority="low"' : ''} /></div>
${body}
</div>
<!-- /LCP_PAGE_SHELL -->`;
  if (html.includes('<!-- LCP_PAGE_SHELL -->')) {
    return html.replace('<!-- LCP_PAGE_SHELL -->', shell);
  }
  return html.replace('<div id="root">', `${shell}\n    <div id="root">`);
}

function injectLcpProductShell(html, product) {
  if (!product?.image) {
    return html.replace(/\s*<!-- LCP_PRODUCT_SHELL -->\s*/i, '\n    ');
  }
  const src = escapeHtml(galleryMobileImage(product.image) || product.image);
  const alt = escapeHtml(product.alt || product.name || 'Product');
  const shell = `<!-- LCP_PRODUCT_SHELL -->
<div id="lcp-product-shell">
<style>
#lcp-product-shell{position:fixed;top:154px;left:0;right:0;bottom:0;z-index:2147483000;display:flex;justify-content:center;align-items:flex-start;pointer-events:none;margin:0;padding:12px 16px 0;background:#0e0d0a;overflow:hidden}
#lcp-product-shell img{width:min(calc(100vw - 32px),560px);height:min(482px,calc(100vh - 180px));max-width:100%;max-height:min(482px,calc(100vh - 180px));object-fit:contain;display:block;background:#111}
@media (max-width:390px){#lcp-product-shell{top:92px}}
</style>
<img
  src="${src}"
  width="${PRODUCT_GALLERY_MOBILE_WIDTH}"
  height="${PRODUCT_GALLERY_MOBILE_WIDTH}"
  alt="${alt}"
  fetchpriority="high"
  loading="eager"
  decoding="async"
/>
</div>
<!-- /LCP_PRODUCT_SHELL -->`;
  if (html.includes('<!-- LCP_PRODUCT_SHELL -->')) {
    return html.replace('<!-- LCP_PRODUCT_SHELL -->', shell);
  }
  return html.replace('<div id="root">', `${shell}\n    <div id="root">`);
}

/** Crawlable body in #root plus a visible overlay that survives the React swap. */
function withPublicPage(html, inner, { productShell, catalogShell } = {}) {
  let out = withSeoBody(html, inner);
  // Product pages paint the gallery in #lcp-product-shell. Leaving the article in the
  // page shell lets late CSS reflow that text and register a large layout shift.
  out = injectLcpPageShell(out, productShell ? '' : catalogShell || inner, {
    catalog: Boolean(catalogShell),
    bannerPriority: productShell ? 'low' : 'high',
  });
  if (productShell) {
    out = injectLcpProductShell(out, productShell);
    // Gallery image is the product LCP. Keep the header banner and logo from competing with it.
    out = out.replace(/\s*<link rel="preload" as="image" href="\/banner5\.avif" fetchpriority="high"\s*\/>/i, '');
    out = out.replace(
      '<link rel="preload" as="image" href="/IBelieveThis.png" />',
      '<link rel="preload" as="image" href="/IBelieveThis.png" fetchpriority="low" />'
    );
  }
  return out;
}

/**
 * LCP hero lives OUTSIDE #root so React.createRoot does not destroy it.
 * Fixed overlay paints immediately; ThemeHome removes #lcp-hero-shell after first slide onLoad.
 */
function injectLcpHeroShell(html, hero) {
  if (!hero?.image) {
    return html.replace(/\s*<!-- LCP_HERO_SHELL[^>]*-->\s*/i, '\n    ');
  }
  const src = escapeHtml(heroImage(hero.image, 640));
  const alt = escapeHtml(hero.title || 'IBelieveThis');
  const shell = `<div id="lcp-hero-shell">
<style>
#lcp-hero-shell{position:fixed;inset:0;width:100%;max-width:100vw;z-index:2147483000;margin:0;padding:0;background:#0b0b0b;display:flex;align-items:center;justify-content:center;pointer-events:none;overflow:hidden}
#lcp-hero-shell img{width:100%;height:calc(100% - 1px);max-width:none;object-fit:cover;display:block;border:0}
</style>
<img
  src="${src}"
  width="640"
  height="427"
  alt="${alt}"
  fetchpriority="high"
  loading="eager"
  decoding="async"
/>
</div>`;
  if (html.includes('<!-- LCP_HERO_SHELL')) {
    return html.replace(/<!-- LCP_HERO_SHELL[^>]*-->/i, shell);
  }
  return html.replace('<div id="root">', `${shell}\n    <div id="root">`);
}

function faqHtml(faqs) {
  return (faqs || [])
    .map(
      (f) =>
        `<section class="seo-faq"><h2>${escapeHtml(f.q)}</h2><p>${escapeHtml(f.a)}</p></section>`
    )
    .join('\n');
}

function orgSchema() {
  return buildOrganizationSchema(settingsForOrg);
}

let settingsForOrg = {};

async function main() {
  if (!fs.existsSync(distDir)) {
    console.error('dist/ missing — run vite build first');
    process.exit(1);
  }

  let template = fs.readFileSync(path.join(distDir, 'index.html'), 'utf8');
  // Strip legacy / prior-prerender stubs so re-runs stay clean
  template = template
    .replace(/<script>document\.addEventListener\('DOMContentLoaded',function\(\)\{var el=document\.getElementById\('seo-prerender'\);[^<]*<\/script>\s*/gi, '')
    .replace(/<div id="seo-prerender"[^>]*>[\s\S]*?<\/div>\s*/gi, '')
    .replace(/<div id="lcp-hero-shell"[\s\S]*?<\/div>\s*/gi, '')
    .replace(/<!-- LCP_PAGE_SHELL -->[\s\S]*?<!-- \/LCP_PAGE_SHELL -->\s*/gi, '<!-- LCP_PAGE_SHELL -->\n    ')
    .replace(/<!-- LCP_PRODUCT_SHELL -->[\s\S]*?<!-- \/LCP_PRODUCT_SHELL -->\s*/gi, '<!-- LCP_PRODUCT_SHELL -->\n    ')
    .replace(/<link\s+rel="preload"\s+as="image"(?![^>]*href="\/IBelieveThis\.png")[^>]*>\s*/gi, '')
    .replace(/<script>\s*window\.__HERO_BOOTSTRAP__\s*=[\s\S]*?<\/script>\s*/gi, '')
    .replace(/<script>\s*window\.__INITIAL_DATA__\s*=[\s\S]*?<\/script>\s*/gi, '')
    .replace(/<div id="lcp-page-shell"[\s\S]*?<\/div>\s*/gi, '')
    .replace(/<div id="lcp-product-shell"[\s\S]*?<\/div>\s*/gi, '')
    .replace(/<script type="application\/ld\+json" id="prerender-jsonld[^"]*"[^>]*>[\s\S]*?<\/script>\s*/gi, '');
  // Ensure a clean empty #root for injection
  if (!/<div id="root"><\/div>/.test(template)) {
    template = template.replace(/<div id="root">[\s\S]*?<\/div>/i, '<div id="root"></div>');
  }
  console.log(`Prerender → ${SITE}`);
  console.log(`API → ${API_ORIGIN || '(none — static pages only)'}`);

  let products = [];
  let categories = [];
  let settings = {};
  let heroBootstrap = null;
  if (!API_ORIGIN) {
    if (!ALLOW_EMPTY_PRERENDER) {
      failPrerender(`Prerender failed: API origin is missing. ${API_ENV_HINT}`);
    }
    console.warn(`ALLOW_EMPTY_PRERENDER=1 — continuing without catalog API. ${API_ENV_HINT}`);
  } else {
    try {
      const [prods, cats, settingsRes, shippingRes] = await Promise.all([
        fetchAllProducts(API_ORIGIN),
        fetchJson(`${API_ORIGIN}/api/categories`),
        fetchJson(`${API_ORIGIN}/api/website-settings`),
        fetchJson(`${API_ORIGIN}/api/shipping`),
      ]);
      products = prods;
      categories = !Array.isArray(cats) ? cats?.categories || [] : cats;
      settings = flattenSettings(settingsRes, shippingRes);
      settingsForOrg = settings;
      console.log(`Products: ${products.length}, Categories: ${categories.length}`);

      const heroRows = settingsRes?.data?.hero || settingsRes?.hero || [];
      if (Array.isArray(heroRows)) {
        const byKey = Object.fromEntries(heroRows.map((s) => [s.key, s.value]));
        if (byKey.hero_slide_1) {
          heroBootstrap = {
            image: byKey.hero_slide_1,
            title: byKey.hero_title_1 || 'Biker Gear & Motorcycle Guardian Bells | IBelieveThis',
            description:
              byKey.hero_description_1 ||
              'Motorcycle guardian bells, biker boots, jackets and riding gloves.',
          };
          console.log('  ✓ hero_slide_1 for LCP preload');
        }
      }
    } catch (e) {
      if (!ALLOW_EMPTY_PRERENDER) {
        failPrerender(
          `Prerender failed: API unreachable after ${FETCH_ATTEMPTS} attempts (${e.message}). ${API_ENV_HINT}`
        );
      }
      console.warn('ALLOW_EMPTY_PRERENDER=1 — API fetch failed:', e.message);
    }
  }

  if ((!products.length || !categories.length) && !ALLOW_EMPTY_PRERENDER) {
    failPrerender(
      `Prerender failed: API returned ${products.length} products and ${categories.length} categories. ${API_ENV_HINT}`
    );
  }

  const siteFaqs = buildSiteFaqs(settings);

  const shells = [
    { path: '/cart', title: `Cart | IBelieveThis`, desc: 'Your IBelieveThis shopping cart.' },
    { path: '/checkout', title: `Checkout | IBelieveThis`, desc: 'Secure checkout at IBelieveThis.' },
    { path: '/login', title: `Login | IBelieveThis`, desc: 'Sign in to IBelieveThis.' },
    { path: '/register', title: `Register | IBelieveThis`, desc: 'Create an IBelieveThis account.' },
    { path: '/admin', title: `Admin | IBelieveThis`, desc: 'Store admin.' },
    { path: '/change-password', title: `Change Password | IBelieveThis`, desc: 'Update your password.' },
  ];
  for (const s of shells) {
    const bootTotals = s.path === '/cart' || s.path === '/checkout';
    writeRoute(
      s.path,
      injectHead(template, {
        title: s.title,
        description: s.desc,
        path: s.path,
        noindex: true,
        initialData: bootTotals
          ? withPublicInitialData({ type: 'page', path: s.path }, settings)
          : undefined,
      })
    );
  }

  const returns = getReturnConfig(settings);

  writeRoute(
    '/about',
    withPublicPage(
      injectHead(template, {
        title: 'About',
        description: buildMetaDescription(
          'IBelieveThis is a US biker gear shop for motorcycle guardian bells, boots, jackets, gloves, hats and patches. Also on Etsy.',
          { settings }
        ),
        path: '/about',
        jsonLd: orgSchema(),
        initialData: withPublicInitialData({ type: 'page', path: '/about' }, settings),
      }),
      aboutPageHtml(settings, SITE)
    )
  );

  writeRoute(
    '/contact',
    withPublicPage(
      injectHead(template, {
        title: 'Contact',
        description: buildMetaDescription(
          'Contact IBelieveThis for motorcycle gear orders, sizing help, and support.',
          { settings }
        ),
        path: '/contact',
        initialData: withPublicInitialData({ type: 'page', path: '/contact' }, settings),
      }),
      contactPageHtml(settings, SITE)
    )
  );

  writeRoute(
    '/return-policy',
    withPublicPage(
      injectHead(template, {
        title: 'Return & Exchange Policy',
        description: buildMetaDescription(
          `${returns.days}-day money-back guarantee and exchanges at IBelieveThis.`,
          { settings }
        ),
        path: '/return-policy',
        initialData: withPublicInitialData({ type: 'page', path: '/return-policy' }, settings),
      }),
      returnPolicyHtml(settings, SITE)
    )
  );

  writeRoute(
    '/privacy-policy',
    withPublicPage(
      injectHead(template, {
        title: 'Privacy Policy',
        description: buildMetaDescription(
          'How IBelieveThis handles customer data, cookies, and Stripe payments.',
          { settings }
        ),
        path: '/privacy-policy',
        initialData: withPublicInitialData({
          type: 'policy',
          key: 'policy_privacy',
          body: String(settings.policy_privacy || '').trim(),
        }, settings),
      }),
      privacyPolicyHtml(settings, SITE)
    )
  );

  writeRoute(
    '/terms-and-conditions',
    withPublicPage(
      injectHead(template, {
        title: 'Terms and Conditions',
        description: buildMetaDescription('Terms and Conditions for shopping at IBelieveThis.', {
          settings,
        }),
        path: '/terms-and-conditions',
        initialData: withPublicInitialData({
          type: 'policy',
          key: 'policy_terms',
          body: String(settings.policy_terms || '').trim(),
        }, settings),
      }),
      termsPolicyHtml(settings, SITE)
    )
  );

  writeRoute(
    '/shipping-policy',
    withPublicPage(
      injectHead(template, {
        title: 'Shipping Policy',
        description: buildMetaDescription(
          'Shipping, processing times, carriers and tracking for IBelieveThis.',
          { settings }
        ),
        path: '/shipping-policy',
        initialData: withPublicInitialData({
          type: 'policy',
          key: 'policy_shipping',
          body: String(settings.policy_shipping || '').trim(),
        }, settings),
      }),
      shippingPolicyHtml(settings, SITE)
    )
  );

  writeRoute(
    '/faq',
    withPublicPage(
      injectHead(template, {
        title: 'FAQ',
        description: buildMetaDescription(
          'Answers about guardian bells, sizing, shipping, returns, care, and contacting IBelieveThis.',
          { settings }
        ),
        path: '/faq',
        jsonLd: [orgSchema(), toFaqPageSchema(siteFaqs)],
        initialData: withPublicInitialData({ type: 'page', path: '/faq' }, settings),
      }),
      `<h1>Frequently Asked Questions</h1>
<p>Short answers for US riders shopping guardian bells, boots, jackets, gloves, and more. ${escapeHtml(shippingPolicySummary(settings))}</p>
${faqHtml(siteFaqs)}
<p><a href="${SITE}/shipping-policy">Shipping Policy</a> · <a href="${SITE}/return-policy">Returns</a> · <a href="${SITE}/contact">Contact</a> · <a href="${SITE}/size-guide">Size Guide</a></p>`
    )
  );

  writeRoute(
    '/size-guide',
    withPublicPage(
      injectHead(template, {
        title: 'Size Guide',
        description: buildMetaDescription(
          'How to measure for motorcycle boots, jackets, riding gloves, and hats at IBelieveThis.',
          { settings }
        ),
        path: '/size-guide',
        initialData: withPublicInitialData({ type: 'page', path: '/size-guide' }, settings),
      }),
      sizeGuideHtml(SITE)
    )
  );

  // Guides index + articles
  const guidesItemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'Motorcycle Gear Guides',
    url: `${SITE}/guides`,
    numberOfItems: GUIDES.length,
    itemListElement: GUIDES.map((g, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: g.title,
      url: `${SITE}/guides/${g.slug}`,
    })),
  };
  const guidesCollection = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Motorcycle Gear Guides',
    url: `${SITE}/guides`,
    description: 'Guides on guardian bells, hanging tips, and choosing biker boots from IBelieveThis.',
  };
  writeRoute(
    '/guides',
    withPublicPage(
      injectHead(template, {
        title: 'Motorcycle Gear Guides',
        description: buildMetaDescription(
          'Guides on guardian bells, hanging tips, and choosing biker boots from IBelieveThis.',
          { settings }
        ),
        path: '/guides',
        jsonLd: [guidesItemList, guidesCollection],
        initialData: withPublicInitialData({ type: 'page', path: '/guides' }, settings),
      }),
      `<h1>Motorcycle Gear Guides</h1>
<p>Practical articles for US riders — guardian bell tradition, hanging tips, and boot fit basics.</p>
<ul>
${GUIDES.map((g) => `<li><a href="${SITE}/guides/${g.slug}">${escapeHtml(g.title)}</a> — ${escapeHtml(g.description)}</li>`).join('\n')}
</ul>`
    )
  );

  for (const g of GUIDES) {
    const guideImage = g.image || `${SITE}/og-image.jpg`;
    const articleLd = {
      '@context': 'https://schema.org',
      '@type': 'Article',
      headline: g.title,
      description: g.description,
      image: guideImage,
      datePublished: g.datePublished,
      dateModified: g.dateModified,
      author: { '@type': 'Organization', name: 'IBelieveThis' },
      publisher: {
        '@type': 'Organization',
        name: 'IBelieveThis',
        logo: { '@type': 'ImageObject', url: `${SITE}/IBelieveThis.png` },
      },
      mainEntityOfPage: `${SITE}/guides/${g.slug}`,
    };
    const quickHtml = g.quickAnswer
      ? `<h2>Quick answer</h2><p>${escapeHtml(g.quickAnswer)}</p>`
      : '';
    writeRoute(
      `/guides/${g.slug}`,
      withPublicPage(
        injectHead(template, {
          title: g.title,
          description: buildMetaDescription(g.description, { settings }),
          path: `/guides/${g.slug}`,
          image: guideImage,
          type: 'article',
          jsonLd: [articleLd, orgSchema()],
          initialData: withPublicInitialData({ type: 'page', path: `/guides/${g.slug}` }, settings),
        }),
        `<article>
<h1>${escapeHtml(g.title)}</h1>
<p>${escapeHtml(g.description)}</p>
<p>By IBelieveThis · Updated ${escapeHtml(g.dateModified)}</p>
${quickHtml}
${g.sections.map((s) => `<h2>${escapeHtml(s.h2)}</h2><p>${escapeHtml(s.body)}</p>`).join('\n')}
<ul>${g.relatedLinks.map((l) => `<li><a href="${SITE}${l.href}">${escapeHtml(l.label)}</a></li>`).join('')}</ul>
</article>`
      )
    );
  }

  const allProductsOrdered = newestFirst(products);
  const allProductsGrid = allProductsOrdered
    .map((p, i) => {
      const img = (Array.isArray(p.images) && p.images[0]) || p.image_url || `${SITE}/og-image.jpg`;
      const price = String(p.discount_price || p.price || '');
      return `<li>
<a href="${SITE}/product/${productSlug(p)}">
${productCardImgHtml(img, productImageAlt(p.name, 0), { lcp: i === 0 })}
<span>${escapeHtml(p.name)}</span>
</a>
${price ? `<span>$${escapeHtml(price)} USD</span>` : ''}
</li>`;
    })
    .join('\n');
  const firstAllImg = (Array.isArray(allProductsOrdered[0]?.images) && allProductsOrdered[0].images[0])
    || allProductsOrdered[0]?.image_url
    || '';
  const allProductsPage = allProductsOrdered.slice(0, 12).map(publicProductPayload);
  const allProductsItemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    name: 'All products',
    url: `${SITE}/all-products`,
    numberOfItems: products.length,
    itemListElement: products.map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      name: p.name,
      url: `${SITE}/product/${productSlug(p)}`,
      image: (Array.isArray(p.images) && p.images[0]) || p.image_url || undefined,
    })),
  };
  writeRoute(
    '/all-products',
    withPublicPage(
      injectHead(template, {
        title: 'Shop All Products',
        description: buildMetaDescription(
          'Browse motorcycle guardian bells, biker boots, jackets, riding gloves, cowboy hats and patches.',
          { settings }
        ),
        path: '/all-products',
        image: firstAllImg || `${SITE}/og-image.jpg`,
        imagePreload: firstAllImg ? {
          href: cardImage(firstAllImg) || firstAllImg,
          imagesrcset: cardSrcSet(firstAllImg),
          imagesizes: PRODUCT_CARD_SIZES,
        } : null,
        initialData: withPublicInitialData({
          type: 'all-products',
          products: allProductsPage,
          pagination: {
            page: 1,
            limit: 12,
            total: allProductsOrdered.length,
            pages: Math.max(1, Math.ceil(allProductsOrdered.length / 12)),
          },
        }, settings),
        jsonLd: [allProductsItemList],
      }),
      `<h1>Shop All Products</h1>
<p>Full IBelieveThis catalog — motorcycle guardian bells, biker boots, jackets, gloves, hats and patches. ${escapeHtml(shippingPolicySummary(settings))}</p>
<ul class="product-grid">${allProductsGrid || '<li>No products listed yet.</li>'}</ul>`,
      { catalogShell: catalogShellHtml(allProductsOrdered) }
    )
  );

  const notFound = injectHead(template, {
    title: 'Page Not Found | IBelieveThis',
    description: 'This page does not exist on IBelieveThis.',
    path: '/404',
    noindex: true,
    initialData: withPublicInitialData({ type: 'page', path: '/404' }, settings),
  });
  const notFoundBody = withPublicPage(
    notFound,
    `<h1>404 — Page not found</h1><p>This URL does not match a product, category, or page in our store.</p><p><a href="${SITE}/">Return home</a> · <a href="${SITE}/all-products">Shop Products</a></p>`
  );
  writeRoute('/404', notFoundBody);
  fs.writeFileSync(path.join(distDir, '404.html'), deferMainStylesheets(notFoundBody), 'utf8');

  const heroPreload = heroBootstrap?.image ? heroPreloadAttrs(heroBootstrap.image) : null;

  const homeCatHtml = (categories || [])
    .map((cat) => {
      const slug = categorySlug(cat);
      const catProducts = products.filter((p) => p.category_id === cat.id).slice(0, 8);
      const links = catProducts
        .map(
          (p) =>
            `<li><a href="${SITE}/product/${productSlug(p)}">${escapeHtml(p.name)}</a></li>`
        )
        .join('');
      return `<section>
<h2><a href="${SITE}/category/${slug}">${escapeHtml(cat.name)}</a></h2>
<p>${escapeHtml(truncateAtWordBoundary(categoryIntro(cat), 280))}</p>
${links ? `<ul>${links}</ul>` : `<p><a href="${SITE}/category/${slug}">Shop ${escapeHtml(cat.name)}</a></p>`}
</section>`;
    })
    .join('\n');

  const featured = products.slice(0, 12);
  const featuredHtml = featured.length
    ? `<section><h2>Featured products</h2><ul>${featured
        .map(
          (p) =>
            `<li><a href="${SITE}/product/${productSlug(p)}">${escapeHtml(p.name)}</a> — $${escapeHtml(
              String(p.discount_price || p.price)
            )}</li>`
        )
        .join('')}</ul></section>`
    : '';

  writeRoute(
    '/',
    withSeoBody(
      injectLcpHeroShell(
        injectHead(template, {
          title: 'Biker Gear & Motorcycle Guardian Bells | IBelieveThis',
          description:
            'Shop US biker gear — motorcycle guardian bells, biker boots, leather jackets, riding gloves, cowboy hats and patches. Ships from the USA.',
          path: '/',
          image: heroBootstrap?.image ? heroImage(heroBootstrap.image, 1200) : undefined,
          heroPreload,
          heroBootstrap,
          jsonLd: [
            orgSchema(),
            {
              '@context': 'https://schema.org',
              '@type': 'WebSite',
              name: 'IBelieveThis',
              url: SITE,
              potentialAction: {
                '@type': 'SearchAction',
                target: `${SITE}/all-products?search={search_term_string}`,
                'query-input': 'required name=search_term_string',
              },
            },
          ],
        }),
        heroBootstrap
      ),
      `<h1>Biker Gear &amp; Motorcycle Guardian Bells | IBelieveThis</h1>
<p>IBelieveThis is a US motorcycle lifestyle shop for guardian bells, biker boots, jackets, riding gloves, cowboy hats and patches. Ships from the USA. Secure checkout by Stripe. Also on <a href="${ETSY}">Etsy</a>.</p>
<p><a href="${SITE}/all-products">Shop all products</a> · <a href="${SITE}/faq">FAQ</a> · <a href="${SITE}/guides">Guides</a> · <a href="${SITE}/size-guide">Size Guide</a> · <a href="${SITE}/contact">Contact</a></p>
${homeCatHtml || '<section><h2>Shop</h2><p><a href="' + SITE + '/all-products">Browse the full catalog</a></p></section>'}
${featuredHtml}`
    )
  );

  {
    const llms = buildLlmsTxt({ site: SITE, settings, categories });
    const llmsFull = buildLlmsFullTxt({ site: SITE, settings, categories });
    fs.writeFileSync(path.join(distDir, 'llms.txt'), llms, 'utf8');
    fs.writeFileSync(path.join(distDir, 'llms-full.txt'), llmsFull, 'utf8');
    console.log('  ✓ /llms.txt');
    console.log('  ✓ /llms-full.txt');
  }

  if (!products.length || !categories.length) {
    console.warn('Skipping product/category deep prerender because the catalog is empty.');
  } else {
  for (const cat of categories) {
    const slug = categorySlug(cat);
    const pathName = `/category/${slug}`;
    const intro = categoryIntro(cat);
    const catProducts = newestFirst(products.filter((p) => p.category_id === cat.id));
    const faqs = faqsForCategory(cat, settings);
    const productLinks = catProducts
      .map((p, i) => {
        const img = (Array.isArray(p.images) && p.images[0]) || p.image_url || '';
        return `<li>
<a href="${SITE}/product/${productSlug(p)}">
${img ? productCardImgHtml(img, productImageAlt(p.name, 0), { lcp: i === 0 }) : ''}
<span>${escapeHtml(p.name)}</span>
</a>
${p.discount_price || p.price ? `<span>$${escapeHtml(String(p.discount_price || p.price))} USD</span>` : ''}
</li>`;
      })
      .join('');
    const firstCatImg = (Array.isArray(catProducts[0]?.images) && catProducts[0].images[0]) || catProducts[0]?.image_url || '';
    const categoryPageProducts = catProducts.slice(0, 12).map(publicProductPayload);

    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        { '@type': 'ListItem', position: 2, name: 'Shop', item: `${SITE}/all-products` },
        { '@type': 'ListItem', position: 3, name: cat.name, item: `${SITE}${pathName}` },
      ],
    };
    const itemList = {
      '@context': 'https://schema.org',
      '@type': 'ItemList',
      name: cat.name,
      url: `${SITE}${pathName}`,
      numberOfItems: catProducts.length,
      itemListElement: catProducts.map((p, i) => ({
        '@type': 'ListItem',
        position: i + 1,
        name: p.name,
        url: `${SITE}/product/${productSlug(p)}`,
        image: (Array.isArray(p.images) && p.images[0]) || p.image_url || undefined,
      })),
    };

    writeRoute(
      pathName,
      withPublicPage(
        injectHead(template, {
          title: cat.name,
          description: buildMetaDescription(intro, { settings }),
          path: pathName,
          image: cat.image_url || firstCatImg || `${SITE}/og-image.jpg`,
          imagePreload: firstCatImg ? {
            href: cardImage(firstCatImg) || firstCatImg,
            imagesrcset: cardSrcSet(firstCatImg),
            imagesizes: PRODUCT_CARD_SIZES,
          } : null,
          initialData: withPublicInitialData({
            type: 'category',
            slug,
            category: cat,
            products: categoryPageProducts,
            pagination: {
              page: 1,
              limit: 12,
              total: catProducts.length,
              pages: Math.max(1, Math.ceil(catProducts.length / 12)),
            },
          }, settings),
          jsonLd: [breadcrumb, itemList, toFaqPageSchema(faqs), orgSchema()],
        }),
        `<h1>${escapeHtml(cat.name)}</h1>
<p>${escapeHtml(intro)}</p>
<nav aria-label="Breadcrumb"><a href="${SITE}/">Home</a> › <a href="${SITE}/all-products">Shop</a> › ${escapeHtml(cat.name)}</nav>
<h2>Products in ${escapeHtml(cat.name)}</h2>
<ul class="product-grid">${productLinks || '<li>No products listed yet.</li>'}</ul>
<h2>FAQ about ${escapeHtml(cat.name)}</h2>
${faqHtml(faqs)}
<p><a href="${SITE}/size-guide">Size Guide</a> · <a href="${SITE}/shipping-policy">Shipping</a> · <a href="${SITE}/contact">Contact</a></p>`
      )
    );
  }

  for (const p of products) {
    const slug = productSlug(p);
    const pathName = `/product/${slug}`;
    const price = String(p.discount_price || p.price);
    const images = [
      ...(Array.isArray(p.images) ? p.images.filter(Boolean) : []),
      p.image_url,
    ].filter(Boolean);
    const uniqueImgs = [...new Set(images)];
    const img = uniqueImgs[0] || `${SITE}/og-image.jpg`;
    const fullDesc = stripText(p.description || `${p.name} from IBelieveThis.`, 8000);
    const metaDesc = buildMetaDescription(fullDesc, { settings });
    const inStock = Number(p.stock_quantity) > 0;
    const catName = p.category_relation?.name || p.category || 'Motorcycle Gear';
    const catSlug = p.category_relation
      ? categorySlug(p.category_relation)
      : p.category
        ? slugify(p.category)
        : null;
    const sizes = Array.isArray(p.sizes) ? p.sizes : [];
    const sizeLabels = sizes
      .map((s) => (typeof s === 'string' ? s : s?.size))
      .filter(Boolean);

    const imgHtml = uniqueImgs
      .map((src, i) => productGalleryImgHtml(src, productImageAlt(p.name, i), { lcp: i === 0 }))
      .join('\n');
    const galleryPreload = uniqueImgs[0] ? galleryPreloadAttrs(uniqueImgs[0]) : null;

    const sizesHtml = sizeLabels.length
      ? `<h2>Available sizes</h2><ul>${sizeLabels
          .map((s) => `<li>${escapeHtml(s)}</li>`)
          .join('')}</ul><p><a href="${SITE}/size-guide">Size Guide</a></p>`
      : '';

    const productLd = buildProductJsonLd({
      product: p,
      settings,
      siteUrl: SITE,
      siteName: 'IBelieveThis',
    });

    const breadcrumb = {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Home', item: `${SITE}/` },
        {
          '@type': 'ListItem',
          position: 2,
          name: catName,
          item: catSlug ? `${SITE}/category/${catSlug}` : `${SITE}/all-products`,
        },
        { '@type': 'ListItem', position: 3, name: p.name, item: `${SITE}${pathName}` },
      ],
    };

    writeRoute(
      pathName,
      withPublicPage(
        injectHead(template, {
          title: p.name,
          description: metaDesc,
          path: pathName,
          image: img,
          type: 'product',
          titleMaxLen: 60,
          imagePreload: galleryPreload,
          initialData: withPublicInitialData({
            type: 'product',
            slug,
            product: publicProductPayload(p),
          }, settings),
          jsonLd: [productLd, breadcrumb, orgSchema()],
        }),
        `<article>
<nav aria-label="Breadcrumb"><a href="${SITE}/">Home</a> › ${
          catSlug
            ? `<a href="${SITE}/category/${catSlug}">${escapeHtml(catName)}</a>`
            : escapeHtml(catName)
        } › ${escapeHtml(p.name)}</nav>
<h1>${escapeHtml(p.name)}</h1>
<p class="price"><strong>$${escapeHtml(price)} USD</strong> · ${
          inStock ? 'In stock' : 'Out of stock'
        }</p>
${(() => {
          const trust = parseEtsyTrust(settings);
          if (!trust) return '';
          return `<p class="pdp-etsy-shop-rating"><a href="${escapeHtml(trust.url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(etsyShopRatingText(trust))}</a></p>`;
        })()}
<p class="buybox-summary">${escapeHtml(shippingPolicySummary(settings))} ${escapeHtml(returnPolicySummary(settings))} <a href="${SITE}/shipping-policy">Shipping Policy</a> · <a href="${SITE}/return-policy">Return &amp; Exchange Policy</a></p>
<div class="description"><p>${escapeHtml(fullDesc).replace(/\n/g, '</p><p>')}</p></div>
${sizesHtml}
<figure>${imgHtml}</figure>
<p><a href="${SITE}/shipping-policy">Shipping &amp; Returns info</a> · <a href="${SITE}/contact">Contact</a> · <a href="${SITE}/faq">FAQ</a></p>
</article>`,
        {
          productShell: uniqueImgs[0]
            ? { image: uniqueImgs[0], name: p.name, alt: productImageAlt(p.name, 0) }
            : null,
        }
      )
    );
  }
  }

  const prerenderedFile = (routePath) => {
    if (routePath === '/') return path.join(distDir, 'index.html');
    return path.join(distDir, routePath.replace(/^\//, ''), 'index.html');
  };
  const requiredPaths = [
    ...PUBLIC_INDEXABLE_STATIC_PATHS,
    ...PUBLIC_NON_INDEXABLE_PRERENDER_PATHS,
  ];
  const missing = requiredPaths.filter((routePath) => !fs.existsSync(prerenderedFile(routePath)));
  if (missing.length) {
    console.error('Prerender missing required routes:', missing.join(', '));
    process.exit(1);
  }
  const leftoverAliases = REDIRECT_ALIAS_PATHS.filter((routePath) =>
    fs.existsSync(prerenderedFile(routePath))
  );
  if (leftoverAliases.length) {
    console.error(
      'Alias routes must 301, not prerender as 200:',
      leftoverAliases.join(', ')
    );
    process.exit(1);
  }

  if (INDEXNOW_KEY) {
    fs.writeFileSync(path.join(distDir, `${INDEXNOW_KEY}.txt`), INDEXNOW_KEY, 'utf8');
    console.log(`  ✓ /${INDEXNOW_KEY}.txt (IndexNow key file)`);
  } else {
    console.log('  · IndexNow inactive (INDEXNOW_KEY empty)');
  }
  if (!BING_TOKEN) {
    console.log('  · Bing verification inactive (BING_VERIFICATION_TOKEN empty)');
  }

  console.log('Prerender complete.');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
