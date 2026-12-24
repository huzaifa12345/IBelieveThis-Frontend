function mainCssLinks() {
  if (typeof document === 'undefined') return [];
  return [...document.querySelectorAll('link[data-main-css]')];
}

function linkApplied(link) {
  if (link.rel === 'stylesheet') {
    try {
      return !!link.sheet || link.rel === 'stylesheet';
    } catch {
      return true;
    }
  }
  try {
    if (link.sheet) return true;
  } catch {
    // Cross-origin sheet access can throw; fall through.
  }
  return false;
}

function stylesheetPending(link) {
  if (link.hasAttribute('data-main-css') && link.rel !== 'stylesheet') return true;
  if (link.rel !== 'stylesheet') return false;
  try {
    return !link.sheet;
  } catch {
    return false;
  }
}

/** True when every deferred main stylesheet is applied, or when none exist (dev). */
export function isMainCssReady() {
  const links = mainCssLinks();
  if (!links.length) return true;
  if (window.__MAIN_CSS_READY__ === 1 && links.every(linkApplied)) return true;
  return links.every(linkApplied);
}

/** True when main CSS and every stylesheet link currently in the document are applied. */
export function arePageStylesReady() {
  if (!isMainCssReady()) return false;
  if (typeof document === 'undefined') return true;
  return ![...document.querySelectorAll('link[rel="stylesheet"], link[data-main-css]')].some(stylesheetPending);
}

/**
 * Resolve after the main CSS bundle is applied.
 * Times out so a failed stylesheet cannot trap the LCP shell forever.
 */
export function whenMainCssReady(timeoutMs = 4000) {
  if (isMainCssReady()) return Promise.resolve();

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearInterval(pollId);
      window.clearTimeout(timeoutId);
      window.removeEventListener('main-css-ready', onReady);
      resolve();
    };
    const onReady = () => {
      if (isMainCssReady()) finish();
    };

    window.addEventListener('main-css-ready', onReady);
    mainCssLinks().forEach((link) => link.addEventListener('load', onReady));

    const started = Date.now();
    const pollId = window.setInterval(() => {
      if (isMainCssReady() || Date.now() - started >= timeoutMs) finish();
    }, 32);
    const timeoutId = window.setTimeout(finish, timeoutMs);
  });
}

/**
 * Resolve after React can paint with the main bundle and any route stylesheets applied.
 * A late route stylesheet keeps the prerender shell in place so the swap does not flash unstyled UI.
 */
export function whenPageStylesReady(timeoutMs = 4000) {
  if (arePageStylesReady()) return Promise.resolve();

  return new Promise((resolve) => {
    let settled = false;
    const finish = () => {
      if (settled) return;
      settled = true;
      window.clearInterval(pollId);
      window.clearTimeout(timeoutId);
      observer.disconnect();
      window.removeEventListener('main-css-ready', onReady);
      resolve();
    };
    const onReady = () => {
      if (!arePageStylesReady()) return;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          if (arePageStylesReady()) finish();
        });
      });
    };

    const observer = new MutationObserver(onReady);
    observer.observe(document.documentElement, { childList: true, subtree: true, attributes: true, attributeFilter: ['rel', 'href'] });
    window.addEventListener('main-css-ready', onReady);

    const started = Date.now();
    const pollId = window.setInterval(() => {
      if (arePageStylesReady() || Date.now() - started >= timeoutMs) finish();
    }, 32);
    const timeoutId = window.setTimeout(finish, timeoutMs);
  });
}
