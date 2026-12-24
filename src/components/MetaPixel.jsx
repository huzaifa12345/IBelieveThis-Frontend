import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView, isMetaPixelEnabled, shouldSkipMetaPixelPath } from '../utils/metaPixel';
import { isLikelyBot } from '../utils/ga4';

/** Fires Meta Pixel PageView on SPA route changes, with GA bot skip and auth/admin path skip. */
export default function MetaPixel() {
  const location = useLocation();

  useEffect(() => {
    if (!isMetaPixelEnabled()) return;
    if (isLikelyBot()) return;
    if (shouldSkipMetaPixelPath(location.pathname)) return;
    trackPageView();
  }, [location.pathname, location.search]);

  return null;
}
