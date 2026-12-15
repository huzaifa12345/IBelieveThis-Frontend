import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { trackSitePageView } from '../utils/siteAnalytics';

/** First-party page views → admin Live Analytics (realtime). */
export default function SiteAnalytics() {
  const location = useLocation();

  useEffect(() => {
    trackSitePageView(location.pathname + location.search, document.title);
  }, [location.pathname, location.search]);

  return null;
}
