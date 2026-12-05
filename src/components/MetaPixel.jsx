import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackPageView, isMetaPixelEnabled } from '../utils/metaPixel';

/** Fires Meta Pixel PageView on every SPA route change. */
export default function MetaPixel() {
  const location = useLocation();

  useEffect(() => {
    if (!isMetaPixelEnabled()) return;
    trackPageView();
  }, [location.pathname, location.search]);

  return null;
}
