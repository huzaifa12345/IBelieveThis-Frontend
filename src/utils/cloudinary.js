/**
 * Optimize Cloudinary delivery URLs.
 * Inserts: /image/upload/f_auto,q_auto,w_XXX,c_limit/ (or c_fill for square cards).
 * Non-Cloudinary URLs are returned unchanged.
 */

const CLOUDINARY_HOST = 'res.cloudinary.com';

export function isCloudinaryUrl(url) {
  return typeof url === 'string' && url.includes(CLOUDINARY_HOST);
}

/**
 * @param {string} url
 * @param {{ width?: number, height?: number, crop?: string, quality?: string }} [opts]
 */
export function cloudinaryUrl(url, opts = {}) {
  if (!url || !isCloudinaryUrl(url)) return url || '';

  const { width, height, crop = 'limit', quality = 'auto' } = opts;
  const transforms = ['f_auto', `q_${quality}`];
  if (width) transforms.push(`w_${Math.round(width)}`);
  if (height) transforms.push(`h_${Math.round(height)}`);
  if (width || height) transforms.push(`c_${crop}`);

  const marker = '/upload/';
  const idx = url.indexOf(marker);
  if (idx === -1) return url;

  const before = url.slice(0, idx + marker.length);
  let after = url.slice(idx + marker.length);

  // Strip an existing transform segment
  if (/^(?:[^/]+,)+[^/]+\//.test(after) || /^[a-z]_/.test(after.split('/')[0] || '')) {
    const parts = after.split('/');
    if (parts[0] && /_/.test(parts[0]) && !/^v\d+$/.test(parts[0])) {
      after = parts.slice(1).join('/');
    }
  }

  return `${before}${transforms.join(',')}/${after}`;
}

/** Card thumbnail default (~300w square) */
export function cardImage(url) {
  return cloudinaryUrl(url, { width: 300, height: 300, crop: 'fill' });
}

/** Product gallery / hero (~800–1200w, c_limit) */
export function galleryImage(url, width = 800) {
  return cloudinaryUrl(url, { width, crop: 'limit' });
}

/** Must match ThemeProductDetail main gallery <img> srcset/sizes on desktop. */
export const PRODUCT_GALLERY_WIDTHS = [600, 1000, 1400];
export const PRODUCT_GALLERY_SIZES = '(max-width: 992px) 100vw, 50vw';
export const PRODUCT_GALLERY_SRC_WIDTH = 1000;
/** Mobile LCP gallery: one URL shared by preload, #lcp-product-shell, and the React hero. */
export const PRODUCT_GALLERY_MOBILE_WIDTH = 600;
export const PRODUCT_GALLERY_MOBILE_QUALITY = 'auto:good';
export const PRODUCT_GALLERY_MOBILE_MQ = '(max-width: 992px)';

export function gallerySrcSet(url) {
  return cloudinarySrcSet(url, PRODUCT_GALLERY_WIDTHS);
}

/** w_600 / q_auto:good — small enough for mobile LCP, same string everywhere. */
export function galleryMobileImage(url) {
  return cloudinaryUrl(url, {
    width: PRODUCT_GALLERY_MOBILE_WIDTH,
    crop: 'limit',
    quality: PRODUCT_GALLERY_MOBILE_QUALITY,
  });
}

export function isMobileGalleryViewport() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return true;
  return window.matchMedia(PRODUCT_GALLERY_MOBILE_MQ).matches;
}

/** Hero src: mobile uses the shared LCP URL; desktop keeps the 1000w gallery src. */
export function galleryHeroSrc(url) {
  if (!url) return '';
  if (isMobileGalleryViewport()) return galleryMobileImage(url) || url;
  return galleryImage(url, PRODUCT_GALLERY_SRC_WIDTH) || url;
}

export function galleryPreloadAttrs(url) {
  if (!url) return null;
  // Single href, no imagesrcset: retina phones otherwise pick 1000w and miss the preload.
  return {
    href: galleryMobileImage(url) || galleryImage(url, PRODUCT_GALLERY_SRC_WIDTH),
  };
}

/** Must match category/all-products card <img> srcset/sizes exactly. */
export const PRODUCT_CARD_SIZES = '(max-width: 768px) 45vw, 22vw';

export function cardPreloadAttrs(url) {
  if (!url) return null;
  return {
    href: cardImage(url),
    imagesrcset: cardSrcSet(url),
    imagesizes: PRODUCT_CARD_SIZES,
  };
}

/**
 * srcSet for responsive images
 * @param {string} url
 * @param {number[]} widths
 * @param {{ crop?: string, height?: number, quality?: string }} [opts]
 */
export function cloudinarySrcSet(url, widths = [400, 800, 1200], opts = {}) {
  if (!isCloudinaryUrl(url)) return undefined;
  const { crop = 'limit', height, quality } = opts;
  return widths
    .map((w) => {
      const transformed = cloudinaryUrl(url, {
        width: w,
        height: height ? Math.round((height / widths[widths.length - 1]) * w) : undefined,
        crop,
        quality,
      });
      return `${transformed} ${w}w`;
    })
    .join(', ');
}

/**
 * Hero display srcset — cap at 640w so mobile DPR cannot pull 1200w on Slow 4G.
 * (412 CSS px × 2.6 DPR ≈ 1070 → would otherwise pick 1200w / ~110KB)
 */
export function heroSrcSet(url) {
  return cloudinarySrcSet(url, [400, 640], { crop: 'limit', quality: 'auto:eco' });
}

/** LCP / first-paint hero URL (640w eco). */
export function heroImage(url, width = 640) {
  return cloudinaryUrl(url, { width, crop: 'limit', quality: 'auto:eco' }) || url || '';
}

/** Open Graph / Twitter share image — exactly 1200×630, c_fill. */
export function ogShareImage(url) {
  if (!url) return '';
  if (!isCloudinaryUrl(url)) return url;
  return cloudinaryUrl(url, { width: 1200, height: 630, crop: 'fill' });
}

/** Product / category cards: 300 / 600 */
export function cardSrcSet(url) {
  if (!isCloudinaryUrl(url)) return undefined;
  return [300, 600]
    .map((w) => `${cloudinaryUrl(url, { width: w, height: w, crop: 'fill' })} ${w}w`)
    .join(', ');
}

/**
 * Preload a SINGLE small hero URL (no imagesrcset).
 * imagesrcset + 100vw on retina phones selects 1200w and kills LCP on Slow 4G.
 */
export function heroPreloadAttrs(url) {
  if (!url) return null;
  return {
    href: heroImage(url, 640),
    imagesrcset: undefined,
    imagesizes: undefined,
  };
}
