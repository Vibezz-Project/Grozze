import { cache } from 'react';
import type { Metadata } from 'next';
import { absoluteUrl, metaText, pageMetadata } from '@/shared/lib/seo';
import { getComingSoonMovies, getMovies, getUnlistedMovie } from './api';
import { setMovies, withOverride } from './model';
import { grozzeMovieOverrides } from './overrides';
import type { Movie } from './types';

/**
 * A movie as the site shows it (catalog + CMS edits), for page metadata on
 * the server. Memoized per request: metadata and the page share one fetch.
 * Null only when the movie really doesn't exist (the page answers 404). A
 * catalog that fails throws instead: Next keeps serving the last good page,
 * and a movie is never taken for missing because of an outage. CMS edits
 * are optional: without them the movie shows its source data.
 */
export const getMovieForSeo = cache(
  async (id: string): Promise<Movie | null> => {
    if (!/^\d+$/.test(id)) return null;
    const [movies, comingSoon, overrides] = await Promise.all([
      getMovies(),
      getComingSoonMovies(),
      grozzeMovieOverrides.list().catch(() => null),
    ]);
    // `status` and the labels read from here (also on the server)
    setMovies(movies, comingSoon);
    const listed =
      movies.find((candidate) => candidate.id === id) ??
      comingSoon?.find((candidate) => candidate.id === id);
    // An empty or partial catalog can't tell that a movie doesn't exist
    if (!listed && (!movies.length || !comingSoon))
      throw new Error('Catálogo incompleto: não dá para confirmar o filme.');
    const base = listed ?? (await getUnlistedMovie(id));
    return base ? withOverride(base, overrides?.movies[id]) : null;
  }
);

/** "1h39" / "45 min" → [hours, minutes], or null when it isn't a duration. */
function parseDuration(label: string | undefined): [number, number] | null {
  const match = String(label || '').match(
    /^(?:(\d+)h)?\s*(?:(\d+)\s*(?:min)?)?$/
  );
  if (!match || (!match[1] && !match[2])) return null;
  return [Number(match[1] || 0), Number(match[2] || 0)];
}

/** "1h39" / "45 min" → ISO 8601 duration ("PT1H39M"). */
function isoDuration(label: string | undefined): string | undefined {
  const parsed = parseDuration(label);
  if (!parsed) return undefined;
  const [h, min] = parsed;
  return `PT${h ? `${h}H` : ''}${min ? `${min}M` : ''}`;
}

/** "1h39" → 5940 (seconds, as `video:duration` wants). */
function durationSeconds(label: string | undefined): number | undefined {
  const parsed = parseDuration(label);
  return parsed ? (parsed[0] * 60 + parsed[1]) * 60 : undefined;
}

const genres = (m: Movie) =>
  m.genre ? m.genre.split(/\s*,\s*/).filter(Boolean) : [];

/** schema.org `Movie` of a movie page. */
export function movieJsonLd(m: Movie, path: string) {
  const person = (name: string) => ({ '@type': 'Person', name });
  return {
    '@context': 'https://schema.org',
    '@type': 'Movie',
    name: m.t,
    url: absoluteUrl(path),
    image: m.poster || m.backdrop || undefined,
    description: metaText(m.syn, 500) || undefined,
    datePublished: m.releaseDate || undefined,
    genre: genres(m).length ? genres(m) : undefined,
    alternateName:
      m.originalTitle && m.originalTitle !== m.t ? m.originalTitle : undefined,
    countryOfOrigin: m.country
      ? m.country
          .split(/\s*,\s*/)
          .filter(Boolean)
          .map((name) => ({ '@type': 'Country', name }))
      : undefined,
    duration: isoDuration(m.dur),
    contentRating: m.rating
      ? m.rating === 'Livre'
        ? 'Livre'
        : `${m.rating} anos`
      : undefined,
    director: m.director ? person(m.director) : undefined,
    actor: m.cast?.length ? m.cast.map(person) : undefined,
    trailer: m.trailer
      ? {
          '@type': 'VideoObject',
          name: `Trailer de ${m.t}`,
          description: `Trailer de ${m.t}.`,
          embedUrl: `https://www.youtube.com/embed/${m.trailer}`,
          thumbnailUrl: `https://i.ytimg.com/vi/${m.trailer}/hqdefault.jpg`,
        }
      : undefined,
  };
}

/**
 * Metadata of a movie page: title, synopsis, backdrop/poster for sharing.
 * The canonical is always `/filme/{id}` (also for a distributor hub's copy).
 */
export function moviePageMetadata(m: Movie | null, id: string): Metadata {
  const path = `/filme/${id}`;
  if (!m) return pageMetadata({ title: 'Filme', path, noindex: true });
  return pageMetadata({
    title: m.t,
    path,
    type: 'video.movie',
    description:
      m.syn ||
      `Sessões, horários e trailer de ${m.t} nos cinemas perto de você.`,
    shareImage: m.backdrop || m.poster,
    keywords: [
      m.t,
      `${m.t} horários`,
      `${m.t} sessões`,
      `${m.t} ingressos`,
      `${m.t} trailer`,
      ...genres(m),
    ],
    movie: {
      actors: m.cast?.slice(0, 10),
      directors: m.director ? [m.director] : undefined,
      duration: durationSeconds(m.dur),
      releaseDate: m.releaseDate || undefined,
      tags: genres(m),
      trailer: m.trailer,
    },
  });
}
