/**
 * Microsoft Clarity — session replay / heatmaps.
 * Set VITE_CLARITY_PROJECT_ID in Frontend/.env and Vercel.
 * Same gating as GA4: env required, skip bots, no extra consent banner.
 */

import { isLikelyBot } from './ga4';

const PROJECT_ID = String(import.meta.env.VITE_CLARITY_PROJECT_ID || '').trim();

const SKIP_PREFIXES = ['/admin', '/login', '/register', '/change-password'];

export function isClarityEnabled() {
  return Boolean(PROJECT_ID);
}

export function shouldSkipClarityPath(pathname = '') {
  return SKIP_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

function shouldLoad(pathname) {
  if (!PROJECT_ID) return false;
  if (typeof window === 'undefined') return false;
  if (isLikelyBot()) return false;
  if (shouldSkipClarityPath(pathname || window.location?.pathname || '')) return false;
  return true;
}

export function ensureClarity(pathname) {
  if (!shouldLoad(pathname)) {
    if (typeof window !== 'undefined' && typeof window.clarity === 'function') {
      window.clarity('stop');
    }
    return null;
  }

  if (typeof window.clarity !== 'function') {
    window.clarity = function clarity() {
      (window.clarity.q = window.clarity.q || []).push(arguments);
    };
    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.clarity.ms/tag/${encodeURIComponent(PROJECT_ID)}`;
    const first = document.getElementsByTagName('script')[0];
    if (first?.parentNode) {
      first.parentNode.insertBefore(script, first);
    } else {
      document.head.appendChild(script);
    }
  } else {
    window.clarity('start');
  }

  return window.clarity;
}
