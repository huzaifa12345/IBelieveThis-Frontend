import { FaEtsy, FaStar } from 'react-icons/fa';
import { useStoreSettings } from '../hooks/useStoreSettings';
import { etsyFooterRatingText, parseEtsyTrust } from '../utils/etsyTrust';

/** Optional Etsy shop rating strip. Hidden unless URL, rating, and review count are all set. */
export default function EtsyTrustStrip() {
  const { get } = useStoreSettings();
  const trust = parseEtsyTrust(get);
  if (!trust) return null;

  return (
    <p className="ts-etsy-trust">
      <a href={trust.url} target="_blank" rel="noopener noreferrer">
        <FaEtsy aria-hidden="true" />
        <FaStar aria-hidden="true" />
        <span>{etsyFooterRatingText(trust)}</span>
      </a>
    </p>
  );
}
