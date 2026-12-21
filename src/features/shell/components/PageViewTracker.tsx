'use client';

import { useEffect, useRef } from 'react';
import { usePathname } from 'next/navigation';
import { pageType, track } from '@/shared/lib/analytics';

/** Pages whose second path segment is the id of what they show. */
const CONTENT_PAGES = new Set(['movie', 'cinema', 'article', 'distributor']);

/**
 * `page_view` on the first load and on every client-side navigation (the
 * site is a SPA after the first page, so GTM's own page view fires once).
 * Waits for the new page's `<title>`. Renders nothing.
 */
export function PageViewTracker() {
  const pathname = usePathname();
  const lastTitle = useRef<string | null>(null);
  useEffect(() => {
    const started = Date.now();
    let timer = 0;
    const send = () => {
      const type = pageType(pathname);
      const segments = pathname.split('/').filter(Boolean);
      lastTitle.current = document.title;
      track('page_view', {
        page_location: window.location.href,
        page_path: pathname,
        page_title: document.title,
        page_type: type,
        content_id: CONTENT_PAGES.has(type)
          ? decodeURIComponent(segments[1] ?? '')
          : undefined,
      });
    };
    // After a navigation Next swaps the <title> a little later: wait for the
    // new one (up to 1.5 s, then send whatever is there)
    const check = () => {
      const title = document.title;
      const ready = title && title !== lastTitle.current;
      if (ready || Date.now() - started > 1500) send();
      else timer = window.setTimeout(check, 50);
    };
    timer = window.setTimeout(check, 50);
    return () => window.clearTimeout(timer);
  }, [pathname]);
  return null;
}
