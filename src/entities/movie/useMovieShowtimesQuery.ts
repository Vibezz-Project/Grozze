'use client';

import { useQuery } from '@tanstack/react-query';
import { hasLocation, registerCinemas } from '@/entities/cinema';
import { CATALOG_CACHE_SECONDS, IS_PREVIEW } from '@/shared/api';
import type { LocationState } from '@/shared/lib/types';
import { useAppStore } from '@/shared/store';
import { getMovieShowtimes } from './api';
import { getMovieShowtimesNear, locationCityKeys } from './previewShowtimes';

/**
 * Query options for a movie's nationwide sessions, shared by every screen
 * that asks for them, so one cache serves all.
 */
export function movieShowtimesQuery(movieId: string) {
  return {
    queryKey: ['catalog', 'showtimes', movieId],
    queryFn: async () => {
      const { rows, cinemas } = await getMovieShowtimes(movieId);
      registerCinemas(cinemas);
      return rows;
    },
    staleTime: CATALOG_CACHE_SECONDS * 1000,
  };
}

/** Test copy: only the sessions around the user (see `previewShowtimes`). */
function nearShowtimesQuery(movieId: string, location: LocationState) {
  const keys = locationCityKeys(location);
  return {
    ...movieShowtimesQuery(movieId),
    queryKey: ['catalog', 'showtimes', movieId, ...keys],
    queryFn: async () => {
      const { rows, cinemas } = await getMovieShowtimesNear(
        movieId,
        keys,
        location
      );
      registerCinemas(cinemas);
      return rows;
    },
    // With the device position, the nearby cities come from the catalog
    enabled: keys.length > 0 || !hasLocation(location),
  };
}

/**
 * Upcoming sessions of one movie (filter them by location): nationwide, or
 * around the user in the test copy.
 */
export function useMovieShowtimesQuery(movieId: string) {
  const location = useAppStore((s) => s.location);
  return useQuery(
    IS_PREVIEW
      ? nearShowtimesQuery(movieId, location)
      : movieShowtimesQuery(movieId)
  );
}
