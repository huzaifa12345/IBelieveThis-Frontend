import { FaEtsy, FaStar } from 'react-icons/fa';
import { useStoreSettings } from '../hooks/useStoreSettings';

function parseTrust(get) {
  const url = String(get('social_etsy') || '').trim();
  const ratingRaw = String(get('etsy_rating') || '').trim();
  const countRaw = String(get('etsy_review_count') || '').trim();
  if (!url || url === '#' || !ratingRaw || !countRaw) return null;

  const rating = Number(ratingRaw);
  const count = Number(String(countRaw).replace(/,/g, ''));
  if (!Number.isFinite(rating) || rating <= 0 || rating > 5) return null;
  if (!Number.isInteger(count) || count <= 0) return null;

  return { url, rating, count };
}

/** Optional Etsy shop rating strip. Hidden unless URL, rating, and review count are all set. */
export default function EtsyTrustStrip() {
  const { get } = useStoreSettings();
  const trust = parseTrust(get);
  if (!trust) return null;

  const ratingLabel = Number.isInteger(trust.rating)
    ? String(trust.rating)
    : trust.rating.toFixed(1);

  return (
    <p className="ts-etsy-trust">
      <a href={trust.url} target="_blank" rel="noopener noreferrer">
        <FaEtsy aria-hidden="true" />
        <FaStar aria-hidden="true" />
        <span>
          {ratingLabel} on Etsy · {trust.count.toLocaleString('en-US')} reviews
        </span>
      </a>
    </p>
  );
}
