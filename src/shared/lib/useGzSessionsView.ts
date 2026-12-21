'use client';

import { useEffect } from 'react';
import { gzSessionsView, type GzSessionsState } from './gz';

/** How much of the schedule must be on screen to count as seen, in px. */
const MIN_VISIBLE_PX = 100;

/**
 * `gz_sessions_view` once the schedule (element `elementId`) is on screen
 * with a loaded result, and again after each finished filter change.
 * Pass `null` while loading: a spinner is never counted as zero.
 */
export function useGzSessionsView(
  elementId: string,
  state: GzSessionsState | null
) {
  const key = state ? JSON.stringify(state) : null;
  useEffect(() => {
    if (!state) return;
    const el = document.getElementById(elementId);
    if (!el) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        const seen =
          entry.isIntersecting &&
          entry.intersectionRect.height >=
            Math.min(MIN_VISIBLE_PX, entry.boundingClientRect.height);
        if (!seen) return;
        gzSessionsView(state);
        observer.disconnect();
      },
      { threshold: [0, 0.05, 0.1, 0.25, 0.5, 1] }
    );
    observer.observe(el);
    return () => observer.disconnect();
    // `key` stands for `state`: a new object with the same values is the same query
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [elementId, key]);
}
