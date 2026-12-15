import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { gaPageView, isGa4Enabled, isLikelyBot } from '../utils/ga4';

/**
 * SPA page views for GA4 (Users by Country / Session source).
 * Skips bots and /admin — Measurement ID required in env.
 */
export default function GaAnalytics() {
  const location = useLocation();

  useEffect(() => {
    if (!isGa4Enabled()) return;
    if (isLikelyBot()) return;
    if (location.pathname.startsWith('/admin')) return;
    gaPageView(location.pathname + location.search, document.title);
  }, [location.pathname, location.search]);

  return null;
}
