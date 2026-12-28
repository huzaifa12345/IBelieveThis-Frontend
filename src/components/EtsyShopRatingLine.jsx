import { useStoreSettings } from '../hooks/useStoreSettings';
import { etsyShopRatingText, parseEtsyTrust } from '../utils/etsyTrust';

/** Shop-level Etsy rating for the product buy box. Hidden when any required setting is missing. */
export default function EtsyShopRatingLine() {
  const { settings } = useStoreSettings();
  const trust = parseEtsyTrust(settings);
  if (!trust) return null;

  return (
    <p className="pdp-etsy-shop-rating">
      <a href={trust.url} target="_blank" rel="noopener noreferrer">
        {etsyShopRatingText(trust)}
      </a>
    </p>
  );
}
