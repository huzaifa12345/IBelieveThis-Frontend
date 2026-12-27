import { useEffect } from 'react';
import { whenPageStylesReady } from '../utils/mainCssReady';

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

function afterPaintAndCss(fn) {
  let painted = false;
  let cssReady = false;
  const tryDrop = () => {
    if (painted && cssReady) fn();
  };
  afterPaint(() => {
    painted = true;
    tryDrop();
  });
  whenPageStylesReady().then(() => {
    cssReady = true;
    tryDrop();
  });
}

/**
 * Keep the prerender overlay until this route has painted AND stylesheets are applied.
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

    const catalogShell = shell.classList.contains('lcp-catalog');
    const catalogReady = () => {
      if (!catalogShell) return true;
      return Boolean(
        document.querySelector('.fb-filter-bar') &&
          document.querySelector('.product-grid-modern')
      );
    };
    const dropWhenAligned = () => {
      if (cancelled) return;
      if (catalogReady()) {
        drop();
        return;
      }
      requestAnimationFrame(dropWhenAligned);
    };
    afterPaintAndCss(dropWhenAligned);
    const timeoutId = window.setTimeout(() => {
      whenPageStylesReady(2000).then(drop);
    }, 4000);
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, []);
}

/** Drop the product LCP image overlay after the gallery image is on screen and CSS is applied. */
export function useClearLcpProductShell(imageReady) {
  useEffect(() => {
    const shell = document.getElementById('lcp-product-shell');
    if (!shell) return undefined;

    let cancelled = false;
    const drop = () => {
      if (!cancelled) dropShell('lcp-product-shell');
    };

    if (imageReady) {
      afterPaintAndCss(drop);
      return () => {
        cancelled = true;
      };
    }

    const timeoutId = window.setTimeout(() => {
      whenPageStylesReady(2000).then(drop);
    }, 4000);
    return () => {
      cancelled = true;
      window.clearTimeout(timeoutId);
    };
  }, [imageReady]);
}
