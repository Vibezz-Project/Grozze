'use client';

import { useEffect } from 'react';
import { useQuery } from '@tanstack/react-query';
import { useCatalogQuery } from '@/entities/catalog';
import { hasLocation, startingCity } from '@/entities/cinema';
import { ipLocation } from '@/shared/api';
import { useAppStore } from '@/shared/store';

/**
 * On the first visit, opens the site already on the visitor's city, from
 * the approximate place of their IP (see `startingCity`): their own
 * municipality when it has cinemas, else their state's capital, else no
 * city (the user picks one, as before). Runs once per browser
 * (`locationAsked`), never over a city the user chose. Renders nothing.
 */
export function AutoLocation() {
  const location = useAppStore((s) => s.location);
  const asked = useAppStore((s) => s.locationAsked);
  const pending = !asked && !hasLocation(location);
  const catalog = useCatalogQuery();
  const ip = useQuery({
    queryKey: ['ip-location'],
    queryFn: ipLocation,
    enabled: pending,
    staleTime: Infinity,
    retry: false,
  });

  useEffect(() => {
    if (!pending || !catalog.data || ip.isPending) return;
    const store = useAppStore.getState();
    const city = ip.data ? startingCity(ip.data) : null;
    if (city) store.setLocationAuto(city);
    store.markLocationAsked();
  }, [pending, catalog.data, ip.isPending, ip.data]);

  return null;
}
