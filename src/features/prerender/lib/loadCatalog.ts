import { cache } from 'react';
import { PHASE_PRODUCTION_BUILD } from 'next/constants';
import { getCinemas, type Cinema } from '@/entities/cinema';
import {
  getComingSoonMovies,
  getMovies,
  grozzeMovieOverrides,
  setMovies,
} from '@/entities/movie';
import type { ContentState } from '@/shared/lib/types';

/**
 * During the build there is no earlier page to keep, and a catalog outage
 * must not stop a deploy: the page goes out without its preview and gets it
 * on the first refresh. Later, the failure is thrown and Next keeps serving
 * the last good page.
 */
function unavailable(err: unknown): null {
  if (process.env.NEXT_PHASE === PHASE_PRODUCTION_BUILD) return null;
  throw err;
}

/**
 * Loads the catalog into the synchronous resolvers (`allMovies`, `status`...)
 * on the server, so the previews follow the same rules as the pages. It is
 * the same public data for every visitor. Returns the CMS edits.
 */
export const loadMovies = cache(
  async (): Promise<{ content: ContentState | null } | null> => {
    try {
      const [movies, comingSoon, content] = await Promise.all([
        getMovies(),
        getComingSoonMovies(),
        grozzeMovieOverrides.list().catch(() => null),
      ]);
      if (!movies.length) throw new Error('O catálogo veio sem filmes.');
      setMovies(movies, comingSoon);
      return { content };
    } catch (err) {
      return unavailable(err);
    }
  }
);

/** Active cinemas by state, city and name. */
export async function loadCinemas(): Promise<Cinema[] | null> {
  try {
    const cinemas = await getCinemas();
    if (!cinemas.length) throw new Error('O catálogo veio sem cinemas.');
    return cinemas.sort(
      (a, b) =>
        a.uf.localeCompare(b.uf) ||
        a.city.localeCompare(b.city, 'pt-BR') ||
        a.name.localeCompare(b.name, 'pt-BR')
    );
  } catch (err) {
    return unavailable(err);
  }
}
