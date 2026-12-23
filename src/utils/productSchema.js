import { SITE_NAME, SITE_URL, productPath, priceValidUntil } from './seo.js';
import { getReturnConfig, getShippingConfig } from './storePolicy.js';

export function cleanPlainText(value, max = 5000) {
  return String(value || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, max);
}

/** GS1 mod-10 check digit for GTIN-8/12/13/14 (digits only, including check digit). */
export function isValidGtinCheckDigit(digits) {
  const s = String(digits ?? '');
  if (!/^\d{8}$|^\d{12}$|^\d{13}$|^\d{14}$/.test(s)) return false;
  const body = s.slice(0, -1);
  const check = Number(s.slice(-1));
  let sum = 0;
  const reversed = body.split('').reverse();
  for (let i = 0; i < reversed.length; i += 1) {
    const n = Number(reversed[i]);
    sum += i % 2 === 0 ? n * 3 : n;
  }
  const expected = (10 - (sum % 10)) % 10;
  return expected === check;
}

/**
 * Emit gtin8/12/13/14 only when the barcode is all digits, a valid GS1 length,
 * and has a correct GS1 check digit. Otherwise omit.
 */
export function gtinProperty(barcode) {
  const digits = String(barcode ?? '').trim();
  if (!isValidGtinCheckDigit(digits)) return null;
  if (digits.length === 8) return { gtin8: digits };
  if (digits.length === 12) return { gtin12: digits };
  if (digits.length === 13) return { gtin13: digits };
  if (digits.length === 14) return { gtin14: digits };
  return null;
}

export function buildProductOfferExtras(settings = {}) {
  const shipping = getShippingConfig(settings);
  const returns = getReturnConfig(settings);
  const returnPolicy = {
    '@type': 'MerchantReturnPolicy',
    applicableCountry: 'US',
    returnPolicyCategory: 'https://schema.org/MerchantReturnFiniteReturnWindow',
    merchantReturnDays: returns.days,
    returnMethod: 'https://schema.org/ReturnByMail',
    customerRemorseReturnFees: 'https://schema.org/ReturnShippingFees',
    itemDefectReturnFees: 'https://schema.org/FreeReturn',
    refundType: 'https://schema.org/FullRefund',
  };
  if (returns.returnShippingFeesAmount != null) {
    returnPolicy.returnShippingFeesAmount = {
      '@type': 'MonetaryAmount',
      value: String(returns.returnShippingFeesAmount),
      currency: 'USD',
    };
  }

  const deliveryTime = {
    '@type': 'ShippingDeliveryTime',
    handlingTime: {
      '@type': 'QuantitativeValue',
      minValue: shipping.handlingDays.min,
      maxValue: shipping.handlingDays.max,
      unitCode: 'DAY',
    },
  };
  if (
    shipping.transitDays &&
    Number.isFinite(shipping.transitDays.min) &&
    Number.isFinite(shipping.transitDays.max)
  ) {
    deliveryTime.transitTime = {
      '@type': 'QuantitativeValue',
      minValue: shipping.transitDays.min,
      maxValue: shipping.transitDays.max,
      unitCode: 'DAY',
    };
  }

  return {
    priceValidUntil: priceValidUntil(1),
    shippingDetails: {
      '@type': 'OfferShippingDetails',
      shippingRate: {
        '@type': 'MonetaryAmount',
        value: String(shipping.schemaRate),
        currency: 'USD',
      },
      shippingDestination: {
        '@type': 'DefinedRegion',
        addressCountry: 'US',
      },
      deliveryTime,
    },
    hasMerchantReturnPolicy: returnPolicy,
  };
}

function productImages(product, siteUrl) {
  const allImages = [
    ...(Array.isArray(product.images) ? product.images.filter(Boolean) : []),
    product.image_url,
  ].filter(Boolean);
  const uniqueImages = [...new Set(allImages)];
  return uniqueImages.length ? uniqueImages : [`${siteUrl}/og-image.jpg`];
}

/**
 * Shared Product JSON-LD for the SPA and prerender.
 * Ratings/reviews are included only when real review data is passed in.
 */
export function buildProductJsonLd({
  product,
  settings = {},
  reviews = [],
  reviewAvg = 0,
  siteUrl = SITE_URL,
  siteName = SITE_NAME,
} = {}) {
  if (!product) return null;

  const path = productPath(product);
  const url = path.startsWith('http') ? path : `${siteUrl}${path}`;
  const stockQty = Number(product.stock_quantity);
  const inStock = Number.isFinite(stockQty) ? stockQty > 0 : true;
  const categoryName = product.category_relation?.name || product.category || 'Motorcycle Gear';
  const description = cleanPlainText(
    product.description || `${product.name} from ${siteName}.`,
    5000
  );
  const brandName = String(product.brand || '').trim() || siteName;
  const mpn = String(product.mpn || '').trim();
  const gtin = gtinProperty(product.barcode);

  const schema = {
    '@context': 'https://schema.org/',
    '@type': 'Product',
    name: product.name,
    image: productImages(product, siteUrl),
    description,
    ...(mpn ? { mpn } : {}),
    ...(gtin || {}),
    category: categoryName,
    brand: { '@type': 'Brand', name: brandName },
    url,
    offers: {
      '@type': 'Offer',
      url,
      priceCurrency: 'USD',
      price: String(product.discount_price || product.price),
      itemCondition: 'https://schema.org/NewCondition',
      availability: inStock ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      seller: { '@type': 'Organization', name: siteName },
      ...buildProductOfferExtras(settings),
    },
  };

  const approvedReviews = Array.isArray(reviews) ? reviews.filter(Boolean) : [];
  if (approvedReviews.length > 0 && Number(reviewAvg) > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: String(Number(Number(reviewAvg).toFixed(1))),
      reviewCount: String(approvedReviews.length),
      bestRating: '5',
      worstRating: '1',
    };
    schema.review = approvedReviews.slice(0, 10).map((r) => ({
      '@type': 'Review',
      author: { '@type': 'Person', name: r.name || r.user_name || 'Customer' },
      datePublished: r.created_at ? String(r.created_at).slice(0, 10) : undefined,
      reviewBody: r.comment || r.review || undefined,
      reviewRating: {
        '@type': 'Rating',
        ratingValue: String(r.rating),
        bestRating: '5',
        worstRating: '1',
      },
    }));
  } else if (Number(product.reviewCount) > 0 && Number(product.averageRating) > 0) {
    schema.aggregateRating = {
      '@type': 'AggregateRating',
      ratingValue: String(product.averageRating),
      reviewCount: String(product.reviewCount),
      bestRating: '5',
      worstRating: '1',
    };
  }

  return schema;
}