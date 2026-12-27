import { lazy, Suspense, useEffect, useRef, useState } from 'react';

const ThemeFooter = lazy(() => import('./ThemeFooter'));

/** Load footer JS/CSS only when the slot nears the viewport, off the LCP path. */
export default function DeferredFooter() {
  const slotRef = useRef(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const node = slotRef.current;
    if (!node || typeof IntersectionObserver !== 'function') {
      setReady(true);
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setReady(true);
          observer.disconnect();
        }
      },
      { rootMargin: '0px' }
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (!ready) {
    return <div ref={slotRef} className="ts-footer-slot" style={{ minHeight: 280 }} aria-hidden="true" />;
  }

  return (
    <Suspense fallback={<div className="ts-footer-slot" style={{ minHeight: 280 }} aria-hidden="true" />}>
      <ThemeFooter />
    </Suspense>
  );
}
