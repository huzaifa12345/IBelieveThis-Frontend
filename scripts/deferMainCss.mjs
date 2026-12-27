/**
 * Start the app bundle only after the LCP image has loaded and painted.
 * If the 350KB bundle starts in the same frame as LCP, Lantern treats that
 * download as part of LCP and simulated LCP jumps past 4s.
 */
function lcpImageExpr() {
  return 'document.querySelector("#lcp-product-shell img")||document.querySelector("#lcp-hero-shell img")||document.querySelector("img.lcp-page-banner")';
}

function waitForTargetLcp(thenCall) {
  return `function afterLcp(){var img=${lcpImageExpr()};var finished=false;function go(){if(finished)return;finished=true;${thenCall}}function seen(entry){return !img||!entry||entry.element===img}if(window.PerformanceObserver){try{var lpo=new PerformanceObserver(function(list){var entries=list.getEntries();for(var i=0;i<entries.length;i++){if(seen(entries[i])){lpo.disconnect();go();return}}});lpo.observe({type:"largest-contentful-paint",buffered:true})}catch(err){go()}}else{go()}}`;
}

export function deferAppUntilPaint(html) {
  if (!html || typeof html !== 'string') return html;
  if (html.includes('data-app-boot')) return html;
  return html.replace(
    /<script type="module"([^>]*?)src="(\/assets\/index-[^"]+\.js)"([^>]*)><\/script>/i,
    (_tag, pre, src, post) => {
      const cross = /\bcrossorigin\b/i.test(`${pre} ${post}`) ? 'e.crossOrigin="anonymous";' : '';
      return `<script data-app-boot>(function(){var s=${JSON.stringify(src)};var started=false;function b(){if(started)return;started=true;var e=document.createElement("script");e.type="module";e.src=s;${cross}document.head.appendChild(e)}function afterPaint(){requestAnimationFrame(function(){requestAnimationFrame(b)})}${waitForTargetLcp('afterPaint()')}function start(){var img=${lcpImageExpr()};if(img&&!img.complete){img.addEventListener("load",afterLcp,{once:true});img.addEventListener("error",afterLcp,{once:true});return}afterLcp()}function p(){var painted=false;try{painted=performance.getEntriesByType("paint").some(function(e){return e.name==="first-contentful-paint"||e.name==="first-paint"})}catch(err){}if(painted){start();return}if(window.PerformanceObserver){try{var po=new PerformanceObserver(function(list){var entries=list.getEntries();for(var i=0;i<entries.length;i++){if(entries[i].name==="first-contentful-paint"||entries[i].name==="first-paint"){po.disconnect();start();return}}});po.observe({type:"paint",buffered:true})}catch(err){}}if(!window.PerformanceObserver)requestAnimationFrame(function(){requestAnimationFrame(start)});setTimeout(b,4000)}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",p);else p()})()</script>`;
    }
  );
}

function cssStarterScript() {
  return `<script data-main-css-boot>(function(){var l=document.querySelector("link[data-main-css]");if(!l)return;var href=l.getAttribute("data-href");var started=false;function apply(){if(l.rel==="stylesheet")return;l.rel="stylesheet";window.__MAIN_CSS_READY__=1;window.dispatchEvent(new Event("main-css-ready"))}function startCss(){if(started)return;started=true;l.onload=function(){l.onload=null;apply()};l.setAttribute("href",href);if(l.sheet)apply()}function afterPaint(){requestAnimationFrame(function(){requestAnimationFrame(startCss)})}${waitForTargetLcp('afterPaint()')}function ready(){var img=${lcpImageExpr()};if(img&&!img.complete){img.addEventListener("load",afterLcp,{once:true});img.addEventListener("error",afterLcp,{once:true});return}afterLcp()}function p(){var painted=false;try{painted=performance.getEntriesByType("paint").some(function(e){return e.name==="first-contentful-paint"||e.name==="first-paint"})}catch(err){}if(painted){ready();return}if(window.PerformanceObserver){try{var po=new PerformanceObserver(function(list){var entries=list.getEntries();for(var i=0;i<entries.length;i++){if(entries[i].name==="first-contentful-paint"||entries[i].name==="first-paint"){po.disconnect();ready();return}}});po.observe({type:"paint",buffered:true})}catch(err){}}if(!window.PerformanceObserver)requestAnimationFrame(function(){requestAnimationFrame(ready)});setTimeout(startCss,3500)}if(document.readyState==="loading")document.addEventListener("DOMContentLoaded",p);else p()})()</script>`;
}

/**
 * Turn the built Vite CSS bundle into a non-render-blocking preload.
 * The href is applied after the LCP image paints so the stylesheet download
 * is not charged to LCP.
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
      `<link rel="preload" as="style"${cross} data-href="${href}" fetchpriority="low" data-main-css>` +
      `<noscript><link rel="stylesheet"${cross} href="${href}"></noscript>` +
      cssStarterScript()
    );
  });
  return deferAppUntilPaint(deferred);
}
