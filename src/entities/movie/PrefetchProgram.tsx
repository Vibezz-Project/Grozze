'use client';

import { useRouteId } from '@/shared/lib/useRouteId';
import { useCinemaProgram } from './useCinemaProgramQuery';
import { useMovieShowtimesQuery } from './useMovieShowtimesQuery';

/**
 * Starts loading a movie's sessions at the same time as the catalog,
 * instead of after it (the program renders behind `CatalogGate`). Renders
 * nothing; the program reads the same cache when it mounts.
 */
export function PrefetchMovieShowtimes({ movieId }: { movieId: string }) {
  useMovieShowtimesQuery(useRouteId(movieId));
  return null;
}

/** Same as `PrefetchMovieShowtimes`, for a cinema's program. */
export function PrefetchCinemaProgram({ cinemaId }: { cinemaId: string }) {
  useCinemaProgram(useRouteId(cinemaId));
  return null;
}
