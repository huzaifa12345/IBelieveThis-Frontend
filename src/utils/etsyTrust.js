/** Shared Etsy shop-rating gate. Hidden unless URL, rating, and review count are all valid. */
export function parseEtsyTrust(source) {
  const read = typeof source === 'function' ? source : (key) => source?.[key];
  const url = String(read('social_etsy') || '').trim();
  const ratingRaw = String(read('etsy_rating') || '').trim();
  const countRaw = String(read('etsy_review_count') || '').trim();
  if (!url || url === '#' || !ratingRaw || !countRaw) return null;

  const rating = Number(ratingRaw);
  const count = Number(String(countRaw).replace(/,/g, ''));
  if (!Number.isFinite(rating) || rating <= 0 || rating > 5) return null;
  if (!Number.isInteger(count) || count <= 0) return null;

  return { url, rating, count };
}

export function etsyRatingLabel(rating) {
  return Number.isInteger(rating) ? String(rating) : Number(rating).toFixed(1);
}

export function etsyFooterRatingText(trust) {
  return `${etsyRatingLabel(trust.rating)} on Etsy · ${trust.count.toLocaleString('en-US')} reviews`;
}

export function etsyShopRatingText(trust) {
  return `Shop rated ${etsyRatingLabel(trust.rating)} on Etsy · ${trust.count.toLocaleString('en-US')} reviews`;
}
