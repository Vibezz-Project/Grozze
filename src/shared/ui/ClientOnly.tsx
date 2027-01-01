'use client';

import { useSyncExternalStore, type ReactNode } from 'react';

const noopSubscribe = () => () => {};

/**
 * Renders children only after the component has mounted in the browser, so
 * the server never renders (and never has to reconcile) markup that depends
 * on localStorage/sessionStorage-derived state (login, favorites, CMS
 * overrides). Equivalent to Astro's `client:only="react"` islands.
 * `fallback` is what the HTML carries until then (it must not read that state).
 */
export function ClientOnly({
  children,
  fallback = null,
}: {
  children: ReactNode;
  fallback?: ReactNode;
}) {
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false
  );
  if (!mounted) return <>{fallback}</>;
  return <>{children}</>;
}
