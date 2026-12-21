'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useQueryClient } from '@tanstack/react-query';
import { cityIdOf, getCities, locationCity } from '@/entities/cinema';
import { DISTRIBUTORS } from '@/entities/distributor';
import {
  clearStoredCampaign,
  gzCreativeClick,
  gzCreativeView,
  gzPageView,
  parseStudioPath,
  setGzSources,
} from '@/shared/lib/gz';
import { useAppStore } from '@/shared/store';

const CITIES_KEY = ['catalog', 'cities'];
/** A creative counts as seen at 50% visible for 1 s. */
const CREATIVE_RATIO = 0.5;
const CREATIVE_DWELL_MS = 1000;

/**
 * Measurement of the studio pages (contract in `shared/lib/gz`):
 * - gives it the consent, the route's studio/film and the picked city;
 * - `gz_page_view` when the page changes (not on filters, dialogs or
 *   anchors), and once for the current screen when the visitor accepts;
 * - creatives marked `data-gz-placement` + `data-gz-creative`: impression
 *   at 50% for 1 s, click on their `data-gz-cta`.
 * Renders nothing.
 */
export function GzTracker() {
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const consent = useAppStore((s) => s.consent?.preferences === true);
  const studio = parseStudioPath(pathname);
  const isStudio = !!studio && DISTRIBUTORS.some((d) => d.slug === studio.slug);
  /** The current page's view was sent: creatives may count from now. */
  const pageReady = useRef(false);
  /** Bumped after each page view, to observe creatives again. */
  const [rescan, setRescanCount] = useState(0);
  const setRescan = useCallback(() => setRescanCount((n) => n + 1), []);

  useEffect(
    () =>
      setGzSources({
        consent: () => useAppStore.getState().consent?.preferences === true,
        page: () => {
          const route = parseStudioPath(window.location.pathname);
          if (!route || !DISTRIBUTORS.some((d) => d.slug === route.slug))
            return null;
          const place = locationCity(useAppStore.getState().location);
          const cities =
            queryClient.getQueryData<
              { id: string; name: string; uf: string }[]
            >(CITIES_KEY);
          return {
            studio_id: route.slug,
            page_type: route.page_type,
            film_id: route.film_id,
            market_id:
              place && cities
                ? (cityIdOf(cities, place) ?? undefined)
                : undefined,
          };
        },
      }),
    [queryClient]
  );

  // The city list gives market_id its catalog code
  useEffect(() => {
    if (isStudio)
      void queryClient
        .fetchQuery({
          queryKey: CITIES_KEY,
          queryFn: getCities,
          staleTime: 60 * 60 * 1000,
        })
        .catch(() => undefined);
  }, [isStudio, queryClient]);

  // Page view on each page change, and once when consent is given
  useEffect(() => {
    pageReady.current = false;
    if (!isStudio || !consent) return;
    const started = Date.now();
    const firstTitle = document.title;
    let timer = 0;
    const send = () => {
      gzPageView(document.title);
      pageReady.current = true;
      setRescan();
    };
    // Next swaps the <title> a little after a navigation: wait for it
    const check = () => {
      const changed = document.title && document.title !== firstTitle;
      if (changed || Date.now() - started > 1500) send();
      else timer = window.setTimeout(check, 50);
    };
    timer = window.setTimeout(check, 50);
    return () => window.clearTimeout(timer);
  }, [pathname, isStudio, consent, setRescan]);

  // Revoked consent: forget the stored campaign (gzPush already stops)
  useEffect(() => {
    if (!consent) clearStoredCampaign();
  }, [consent]);

  // Creative impressions
  useEffect(() => {
    if (!isStudio || !consent) return;
    const timers = new Map<Element, number>();
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const visible = entry.intersectionRatio >= CREATIVE_RATIO;
          if (visible && !timers.has(el) && pageReady.current) {
            timers.set(
              el,
              window.setTimeout(() => {
                timers.delete(el);
                const { gzPlacement, gzCreative, gzFilm } = el.dataset;
                if (el.isConnected && gzPlacement && gzCreative)
                  gzCreativeView(gzPlacement, gzCreative, gzFilm);
              }, CREATIVE_DWELL_MS)
            );
          } else if (!visible && timers.has(el)) {
            window.clearTimeout(timers.get(el));
            timers.delete(el);
          }
        }
      },
      { threshold: [0, CREATIVE_RATIO, 1] }
    );
    const observed = new Set<Element>();
    const scan = () => {
      document
        .querySelectorAll('[data-gz-placement][data-gz-creative]')
        .forEach((el) => {
          if (observed.has(el)) return;
          observed.add(el);
          observer.observe(el);
        });
    };
    scan();
    const mutations = new MutationObserver(scan);
    mutations.observe(document.body, { childList: true, subtree: true });
    return () => {
      mutations.disconnect();
      observer.disconnect();
      timers.forEach((t) => window.clearTimeout(t));
    };
    // `rescan` changes after each page view: observe again so creatives
    // already on screen count for the new page
  }, [isStudio, consent, rescan]);

  // Creative CTA clicks
  useEffect(() => {
    if (!isStudio) return;
    const onClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      const cta = target?.closest('[data-gz-cta]');
      const creative = cta?.closest<HTMLElement>(
        '[data-gz-placement][data-gz-creative]'
      );
      const { gzPlacement, gzCreative, gzFilm } = creative?.dataset ?? {};
      if (gzPlacement && gzCreative)
        gzCreativeClick(gzPlacement, gzCreative, gzFilm);
    };
    document.addEventListener('click', onClick, true);
    return () => document.removeEventListener('click', onClick, true);
  }, [isStudio]);

  return null;
}
