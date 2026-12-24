/**
 * Start the app bundle after the first paint so the prerender shell can paint
 * without waiting on the main JS. Lantern otherwise treats that script as render-blocking.
 */
export function deferAppUntilPaint(html) {
  if (!html || typeof html !== 'string') return html;
  if (html.includes('data-app-boot')) return html;
  return html.replace(
    /<script type="module"([^>]*?)src="(\/assets\/index-[^"]+\.js)"([^>]*)><\/script>/i,
    (_tag, pre, src, post) => {
      const cross = /\bcrossorigin\b/i.test(`${pre} ${post}`) ? 'e.crossOrigin="anonymous";' : '';
      return `<script data-app-boot>(function(){var s=${JSON.stringify(src)};function b(){var e=document.createElement("script");e.type="module";e.src=s;${cross}document.head.appendChild(e)}function p(){requestAnimationFrame(function(){requestAnimationFrame(b)})}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",p);else p()})()</script>`;
    }
  );
}

/**
 * Turn the built Vite CSS bundle into a non-render-blocking preload.
 * Inline LCP shells cover first paint until the stylesheet is applied.
 */
export function deferMainStylesheets(html) {
  if (!html || typeof html !== 'string') return html;
  if (html.includes('data-main-css')) return deferAppUntilPaint(html);

  const deferred = html.replace(/<link\b([^>]*?)>/gi, (tag, attrs) => {
    if (!/\brel\s*=\s*["']stylesheet["']/i.test(attrs)) return tag;
    const href = attrs.match(/\bhref\s*=\s*["']([^"']+)["']/i)?.[1];
    if (!href || !/\/assets\/[^"'?]+\.css(?:\?|$)/i.test(href)) return tag;
    const cross = /\bcrossorigin\b/i.test(attrs) ? ' crossorigin' : '';
    return (
      `<link rel="preload" as="style"${cross} href="${href}" fetchpriority="low" data-main-css onload="this.onload=null;this.rel='stylesheet';window.__MAIN_CSS_READY__=1;window.dispatchEvent(new Event('main-css-ready'))">` +
      `<noscript><link rel="stylesheet"${cross} href="${href}"></noscript>` +
      `<script>(function(l){if(!l)return;function a(){if(l.rel==="stylesheet")return;l.rel="stylesheet";window.__MAIN_CSS_READY__=1;window.dispatchEvent(new Event("main-css-ready"))}if(l.sheet)a();else l.addEventListener("load",a)})(document.querySelector("link[data-main-css]"))</script>`
    );
  });
  return deferAppUntilPaint(deferred);
}
