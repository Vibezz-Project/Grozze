import { dateLabel, nowInSaoPaulo, validDate } from '@/shared/lib/date';
import { normalize } from '@/shared/lib/text';
import {
  distributorName,
  distributorSlug,
  studioOfUpcoming,
} from '@/entities/distributor';
import { safeImage, videoId } from '@/shared/lib/media';
import type { Movie, Showtime } from './types';
import {
  CATALOG_IMAGE_URL,
  type ApiComingSoonMovie,
  type ApiComingSoonResponse,
  type ApiMovie,
  type ApiMoviesResponse,
  catalogGet,
  type ApiCinemaResponse,
  type ApiShowtimeRoom,
  type ApiShowtimesResponse,
  type ApiTopWeekResponse,
} from '@/shared/api';
import { type Cinema, toCinema } from '@/entities/cinema';

/** File names are relative to the image host; full URLs pass through. */
export function catalogImage(file: string | null | undefined): string {
  const fileName = String(file || '').trim();
  if (!fileName) return '';
  return safeImage(
    /^https?:\/\//i.test(fileName)
      ? fileName
      : `${CATALOG_IMAGE_URL}/${encodeURIComponent(fileName)}`
  );
}

/** "99" → "1h39"; "45" → "45 min". */
function duration(minutes: string | null): string {
  const total = Number.parseInt(minutes || '', 10);
  if (!Number.isFinite(total) || total <= 0) return '';
  if (total < 60) return `${total} min`;
  return `${Math.floor(total / 60)}h${String(total % 60).padStart(2, '0')}`;
}

/** "0" / "Livre" → "Livre"; "16 anos" → "16"; "Verifique..." → "". */
function rating(value: string | null): string {
  const text = String(value || '').trim();
  if (/^0$|livre/i.test(text)) return 'Livre';
  return text.match(/^\d+/)?.[0] || '';
}

/** Spelling variants the API uses for the same genre. */
const GENRE_ALIASES: Record<string, string> = {
  'ficção-científica': 'Ficção científica',
};

/**
 * Cleans the API genre list into "Drama, Terror": accepts plain lists and
 * JSON-array strings ('["Drama", "Terror"]'), capitalizes ("animação" →
 * "Animação"), unifies spelling variants and drops duplicates.
 */
function genres(value: string | null): string {
  const names = String(value || '')
    .replace(/[[\]"]/g, '')
    .split(',')
    .map((name) => name.trim().replace(/\s+/g, ' '))
    .filter(Boolean)
    .map(
      (name) =>
        GENRE_ALIASES[name.toLocaleLowerCase('pt-BR')] ||
        name.charAt(0).toLocaleUpperCase('pt-BR') + name.slice(1)
    );
  return [...new Set(names)].join(', ');
}

/** "YYYY-MM-DD HH:mm:ss" → "YYYY-MM-DD"; '' when missing or invalid. */
const day = (value: string | null | undefined) => {
  const date = String(value || '').slice(0, 10);
  return validDate(date) ? date : '';
};

/** Maps an API movie to the app's `Movie`. */
export function toMovie(m: ApiMovie): Movie {
  const asset = (type: string) =>
    m.assets?.find((candidate) => candidate.type === type);
  const released = day(m.release_date);
  const firstShowtime = day(m.first_showtime_date);
  const today = nowInSaoPaulo().date;
  // A past release whose sessions haven't started yet is a re-release (or a
  // return to theaters): what matters to the user is when sessions begin.
  const releaseDate =
    !released || (released < today && firstShowtime > today)
      ? firstShowtime || released
      : released;
  const poster = catalogImage(m.poster || asset('cartaz')?.image);
  const title = m.title.trim();
  const originalTitle = (m.original_title || '').trim();
  return {
    id: String(m.id),
    t: title,
    originalTitle:
      originalTitle && normalize(originalTitle) !== normalize(title)
        ? originalTitle
        : '',
    country: (m.country_origin || '').trim(),
    genre: genres(m.genres),
    dur: duration(m.duration),
    rating: rating(m.age_rating),
    syn: (m.synopsis || '').trim(),
    cast: (m.cast || '')
      .split(/\r?\n|,/)
      .map((name) => name.trim())
      .filter(Boolean)
      .slice(0, 4),
    director: (m.director || '').trim(),
    distLabel: (m.distributor || '').trim(),
    dist: distributorSlug(m.distributor),
    release: dateLabel(releaseDate),
    releaseDate,
    originalRelease: released,
    firstShowtime,
    preRelease: day(m.pre_release_date),
    source: 'API do catálogo',
    poster,
    backdrop: catalogImage(asset('capa')?.image) || poster,
    trailer: videoId(m.trailer || asset('trailer')?.url),
  };
}

/** `GET /api/movies` — movies with upcoming sessions. */
export async function getMovies(): Promise<Movie[]> {
  const res = await catalogGet<ApiMoviesResponse>('/movies');
  return (res?.movies || []).map(toMovie);
}

/** The week's most watched movies in a city (box-office audience). */
export interface TopWeek {
  /** City name, as the catalog spells it. */
  city: string;
  /** "YYYY-MM-DD"; '' when the catalog has no week yet. */
  start: string;
  end: string;
  /** Most watched first. */
  movies: Movie[];
}

/**
 * `GET /api/movies/top-week?city_id=` — the week's ranking in a city;
 * `null` when the city is unknown. Movies without an audience are left out.
 */
export async function getTopWeek(cityId: string): Promise<TopWeek | null> {
  if (!/^\d+$/.test(cityId)) return null;
  const res = await catalogGet<ApiTopWeekResponse>(
    `/movies/top-week?city_id=${cityId}`
  );
  if (!res) return null;
  return {
    city: res.city?.name?.trim() || '',
    start: day(res.week?.start_date),
    end: day(res.week?.end_date),
    movies: (res.movies || [])
      .filter((m) => (m.audience ?? 0) > 0)
      .map(toMovie),
  };
}

/** A coming-soon entry in the `/movies` shape, so `toMovie` maps it. */
const fromComingSoon = (m: ApiComingSoonMovie): ApiMovie => ({
  id: m.ID,
  title: String(m.TITULO || ''),
  original_title: m.ORIGINALTITULO,
  synopsis: m.SINOPSE,
  director: m.DIRETOR,
  cast: m.ELENCO,
  genres: m.GENERO,
  duration: m.DURACAO,
  age_rating: m.IDADE,
  country_origin: m.ORIGEM,
  distributor: null,
  release_date: m.ESTREIA,
  pre_release_date: m.PRE_ESTREIA,
  assets: [],
  poster: m.POSTER,
  trailer: null,
});

/**
 * Coming-soon entries carry no distributor: a studio claims its releases in
 * `STUDIOS[slug].upcoming`, so they show on its page and link through it.
 */
function withUpcomingStudio(m: Movie): Movie {
  if (m.dist) return m;
  const slug = studioOfUpcoming(m.id);
  return slug ? { ...m, dist: slug, distLabel: distributorName(slug) } : m;
}

/**
 * `GET /api/movies/coming-soon` — the releases the coming-soon page lists,
 * sessions or not. `null` when the route fails: the page then falls back
 * to the upcoming movies `/movies` has.
 */
export async function getComingSoonMovies(): Promise<Movie[] | null> {
  try {
    const res = await catalogGet<ApiComingSoonResponse>('/movies/coming-soon');
    if (!res || !Array.isArray(res.movies)) return null;
    return res.movies
      .filter((m) => m.ID && m.TITULO)
      .map((m) => withUpcomingStudio(toMovie(fromComingSoon(m))));
  } catch {
    return null;
  }
}

/** Every movie the site has a page for: with sessions first, then announced. */
export async function getCatalogMovies(): Promise<Movie[]> {
  const [movies, comingSoon] = await Promise.all([
    getMovies(),
    getComingSoonMovies(),
  ]);
  const ids = new Set(movies.map((m) => m.id));
  return [...movies, ...(comingSoon || []).filter((m) => !ids.has(m.id))];
}

const LANGUAGES: Record<string, string> = {
  dubbed: 'Dublado',
  subtitled: 'Legendado',
  national: 'Nacional',
  original: 'Nacional',
};

/** API language → Portuguese label; unknown values pass through. */
function language(value: string | null): string {
  const text = String(value || '').trim();
  return LANGUAGES[text.toLowerCase()] || text || 'Não informado';
}

/** "IMAX 2D", "3D"... */
function tech(room: ApiShowtimeRoom): string {
  return (
    [room.imax ? 'IMAX' : '', String(room.format || '').trim()]
      .filter(Boolean)
      .join(' ') || 'Tradicional'
  );
}

/** Sales channel name from the checkout URL ("checkout.ingresso.com"). */
function seller(url: string): string {
  try {
    const host = new URL(url).hostname.replace(/^(www|checkout)\./, '');
    if (host.startsWith('ingresso.')) return 'Ingresso.com';
    const name = host.split('.')[0];
    return name.charAt(0).toUpperCase() + name.slice(1);
  } catch {
    return '';
  }
}

/** Flattens days → cinemas → rooms → times into one row per session. */
export function toShowtimes(res: ApiShowtimesResponse): {
  rows: Showtime[];
  cinemas: Cinema[];
} {
  const movieId = String(res.movie.id);
  const rows: Showtime[] = [];
  const cinemas = new Map<string, Cinema>();
  for (const day of res.showtimes || []) {
    for (const apiCinema of day.cinemas || []) {
      const theater = String(apiCinema.id);
      if (!cinemas.has(theater)) cinemas.set(theater, toCinema(apiCinema));
      rows.push(
        ...sessionRows(movieId, theater, day.date, apiCinema.rooms || [])
      );
    }
  }
  return { rows, cinemas: [...cinemas.values()] };
}

/**
 * One row per session of a movie's rooms in one cinema on one day. The id
 * is the same whichever endpoint the session came from, so the session
 * dialog finds it again (`movie|cinema|date|room|time`).
 */
function sessionRows(
  movieId: string,
  theater: string,
  date: string,
  rooms: ApiShowtimeRoom[]
): Showtime[] {
  const rows: Showtime[] = [];
  for (const room of rooms) {
    for (const slot of room.times || []) {
      const time = slot.time.slice(0, 5);
      const purchaseUrl = /^https:\/\//.test(slot.purchase_url || '')
        ? slot.purchase_url!
        : '';
      rows.push({
        id: [movieId, theater, date, room.id, time].join('|'),
        movie: movieId,
        theater,
        date,
        time,
        tech: tech(room),
        lang: language(room.language),
        room: room.name,
        seller: purchaseUrl ? seller(purchaseUrl) : '',
        purchaseUrl,
      });
    }
  }
  return rows;
}

/**
 * `GET /api/cinemas/{id}`: the cinema and its whole program in one call.
 * Movies come with their data, so the ones missing from the catalog list
 * (festival screenings, for instance) can still be shown.
 */
export async function getCinemaShowtimes(id: string): Promise<{
  cinema: Cinema | null;
  movies: Movie[];
  rows: Showtime[];
}> {
  if (!/^\d+$/.test(id)) return { cinema: null, movies: [], rows: [] };
  const res = await catalogGet<ApiCinemaResponse>(`/cinemas/${id}`);
  if (!res?.cinema) return { cinema: null, movies: [], rows: [] };
  const theater = String(res.cinema.id);
  const movies = new Map<string, Movie>();
  const rows: Showtime[] = [];
  for (const day of res.showtimes || []) {
    for (const apiMovie of day.movies || []) {
      const movieId = String(apiMovie.id);
      if (!movies.has(movieId)) movies.set(movieId, toMovie(apiMovie));
      rows.push(
        ...sessionRows(movieId, theater, day.date, apiMovie.rooms || [])
      );
    }
  }
  return { cinema: toCinema(res.cinema), movies: [...movies.values()], rows };
}

/**
 * `GET /api/movies/showtimes/{id}`. Empty when the movie doesn't exist. The
 * response is nationwide (several MB), so callers filter by location; one
 * cinema's sessions come from its program (`getCinemaShowtimes`) instead.
 */
export async function getMovieShowtimes(
  id: string
): Promise<{ rows: Showtime[]; cinemas: Cinema[] }> {
  if (!/^\d+$/.test(id)) return { rows: [], cinemas: [] };
  const res = await catalogGet<ApiShowtimesResponse>(`/movies/showtimes/${id}`);
  return res ? toShowtimes(res) : { rows: [], cinemas: [] };
}

/**
 * A movie off the catalog lists that still has sessions (festival
 * screenings, seen in a cinema's program). `null` when there's none.
 */
export async function getUnlistedMovie(id: string): Promise<Movie | null> {
  if (!/^\d+$/.test(id)) return null;
  const res = await catalogGet<ApiShowtimesResponse>(`/movies/showtimes/${id}`);
  return res?.movie && res.showtimes?.length ? toMovie(res.movie) : null;
}

/** A session about to start, for "Começando agora". */
export interface StartingSession {
  /** Same id as the session dialog takes ("movie|cinema|date|room|time"). */
  id: string;
  movie: string;
  /** From the cinema's program: festival screenings may be off the catalog. */
  title: string;
  cinema: string;
  time: string;
  room: string;
  tech: string;
  lang: string;
}

/**
 * Movies with upcoming sessions in one city, as the Grozze API's
 * `/catalog/city-program` returns it (built there, one city at a time).
 */
export interface CityProgram {
  /** Movie id → number of upcoming sessions in the city. */
  movies: Record<string, number>;
  /** Cinemas of the catalog in the city. */
  cinemas: number;
  /**
   * Today's sessions starting within the next two hours, by time (the API
   * trims them at request time; the screen shows the next hour).
   */
  starting: StartingSession[];
}
