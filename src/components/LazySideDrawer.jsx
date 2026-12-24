import { lazy, Suspense, useEffect, useState } from 'react';

const SideDrawer = lazy(() => import('./SideDrawer'));

/** Load the drawer chunk only after the menu is opened. */
export default function LazySideDrawer({ isOpen, onClose }) {
  const [ready, setReady] = useState(isOpen);

  useEffect(() => {
    if (isOpen) setReady(true);
  }, [isOpen]);

  if (!ready) return null;

  return (
    <Suspense fallback={null}>
      <SideDrawer isOpen={isOpen} onClose={onClose} />
    </Suspense>
  );
}
