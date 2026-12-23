import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { ensureClarity, isClarityEnabled } from '../utils/clarity';

/**
 * Loads Microsoft Clarity only when VITE_CLARITY_PROJECT_ID is set.
 * Skips bots and /admin /login /register /change-password.
 */
export default function ClarityAnalytics() {
  const location = useLocation();

  useEffect(() => {
    if (!isClarityEnabled()) return;
    ensureClarity(location.pathname);
  }, [location.pathname]);

  return null;
}
