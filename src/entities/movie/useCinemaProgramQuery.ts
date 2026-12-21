'use client';

import { queryOptions, useQuery } from '@tanstack/react-query';
import { registerCinemas } from '@/entities/cinema';
import { CATALOG_CACHE_SECONDS } from '@/shared/api';
import { getCinemaShowtimes } from './api';
import { registerMovies } from './model';

/**
 * A cinema's whole program (`GET /api/cinemas/{id}`): every day it has
 * sessions, each movie's rooms and times. Movies missing from the catalog
 * list are registered so their links resolve. The cinema page and the
 * session dialog share it, and the Grozze API already holds it for the
 * city lists, so it rarely costs a request to the catalog.
 */
export function useCinemaProgram(cinemaId: string) {
  return useQuery(cinemaProgramQuery(cinemaId));
}

/** Query of `useCinemaProgram`, for lists of cinemas (`useQueries`). */
export function cinemaProgramQuery(cinemaId: string) {
  return queryOptions({
    queryKey: ['catalog', 'cinema-program', cinemaId],
    queryFn: async () => {
      const program = await getCinemaShowtimes(cinemaId);
      registerMovies(program.movies);
      if (program.cinema) registerCinemas([program.cinema]);
      return program;
    },
    staleTime: CATALOG_CACHE_SECONDS * 1000,
    enabled: !!cinemaId,
  });
}
