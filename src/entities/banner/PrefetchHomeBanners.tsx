'use client';

import { useHomeBannersQuery } from './useHomeBannersQuery';

/**
 * Starts loading the home carousel's banners together with the catalog
 * (placed outside `CatalogGate`), instead of only once the catalog is in:
 * the hero, the page's main image, shows one request sooner. Renders nothing.
 */
export function PrefetchHomeBanners() {
  useHomeBannersQuery();
  return null;
}
