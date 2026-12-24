import { useEffect } from 'react';

function dropShell(id) {
  if (typeof document === 'undefined') return;
  document.getElementById(id)?.remove();
}

function afterPaint(fn) {
  if (typeof requestAnimationFrame === 'function') {
    requestAnimationFrame(() => requestAnimationFrame(fn));
  } else {
    fn();
  }
}

/**
 * Keep the prerender overlay until this route has mounted and painted.
 * Matches ThemeHome: double rAF after paint, ~4s safety timeout.
 */
export function useClearLcpPageShell() {
  useEffect(() => {
    const shell = document.getElementById('lcp-page-shell');
    if (!shell) return undefined;

    let cancelled = false;
    const drop = () => {
      if (!cancelled) dropShell('lcp-page-shell');
    };

    afterPaint(drop);
    const timeoutId = window.setTimeout(drop, 4000);
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, []);
}

/** Drop the product LCP image overlay after the gallery image is on screen. */
export function useClearLcpProductShell(imageReady) {
  useEffect(() => {
    const shell = document.getElementById('lcp-product-shell');
    if (!shell) return undefined;

    let cancelled = false;
    const drop = () => {
      if (!cancelled) dropShell('lcp-product-shell');
    };

    if (imageReady) {
      afterPaint(drop);
      return () => {
        cancelled = true;
      };
    }

    const timeoutId = window.setTimeout(drop, 4000);
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [imageReady]);
}
