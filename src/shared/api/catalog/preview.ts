import type {
  ApiCinema,
  ApiCinemaResponse,
  ApiComingSoonMovie,
  ApiMovie,
  ApiShowtimesResponse,
} from './apiTypes';

/**
 * Test copy of the site ("cópia"): a static build whose sessions come from
 * the sessions API (ready-made JSON files), not from the Grozze API. Turned
 * on by `NEXT_PUBLIC_SESSIONS_API_URL` at build time; without it nothing in
 * this file runs and the site works as always.
 */
export const SESSIONS_API_URL = (
  process.env.NEXT_PUBLIC_SESSIONS_API_URL || ''
).replace(/\/+$/, '');

export const IS_PREVIEW = !!SESSIONS_API_URL;

/** Folder the copy is served from (`basePath`), e.g. "/copia". */
export const PREVIEW_BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** "SP", "São José dos Campos" → "sp-sao-jose-dos-campos", as the files are named. */
export const cityKey = (uf: string, city: string) => {
  const clean = (value: string) =>
    value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .trim()
      .toLowerCase();
  return `${clean(uf)}-${clean(city)
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')}`;
};

/**
 * What the sessions API doesn't carry (posters, trailers, synopses,
 * addresses, coordinates): a fixed file published with the copy.
 */
interface Sheets {
  filmes: Record<string, ApiMovie>;
  cinemas: Record<string, Partial<ApiCinema>>;
  /** Movies of the home carousel. */
  destaques?: string[];
}

const NO_SHEETS: Sheets = { filmes: {}, cinemas: {} };

async function getJson<T>(url: string): Promise<T | null> {
  const res = await fetch(url, { headers: { Accept: 'application/json' } });
  if (res.status === 404) return null;
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return (await res.json()) as T;
}

let sheets: Promise<Sheets> | null = null;

/** Loaded once per visit; the sessions still show if it fails. */
const getSheets = () =>
  (sheets ??= getJson<Sheets>(`${PREVIEW_BASE_PATH}/fichas.json`)
    .then((body) => body ?? NO_SHEETS)
    .catch(() => {
      sheets = null;
      return NO_SHEETS;
    }));

export const previewHighlights = async () =>
  (await getSheets()).destaques ?? [];

/** `base` with its empty fields taken from `sheet`. */
function fill<T extends object>(base: T, sheet: Partial<T> | undefined): T {
  if (!sheet) return base;
  const merged = { ...sheet, ...base };
  for (const key of Object.keys(sheet) as (keyof T)[]) {
    if (base[key] === null || base[key] === undefined || base[key] === '')
      merged[key] = sheet[key] as T[keyof T];
  }
  return merged;
}

const session = <T>(path: string) => getJson<T>(`${SESSIONS_API_URL}/${path}`);

async function movies() {
  const [list, { filmes }] = await Promise.all([
    session<{ movies: ApiMovie[] }>('filmes.json'),
    getSheets(),
  ]);
  return {
    movies: (list?.movies ?? []).map((m) => fill(m, filmes[m.id])),
  };
}

/** Announced movies without sessions yet, in the coming-soon field names. */
async function comingSoon() {
  const [{ movies: playing }, { filmes }] = await Promise.all([
    movies(),
    getSheets(),
  ]);
  const ids = new Set(playing.map((m) => String(m.id)));
  const today = new Date().toISOString().slice(0, 10);
  return {
    movies: Object.values(filmes)
      .filter((m) => !ids.has(String(m.id)) && (m.release_date ?? '') > today)
      .map((m): ApiComingSoonMovie => ({
        ID: m.id,
        TITULO: m.title,
        ORIGINALTITULO: m.original_title,
        ESTREIA: m.release_date,
        PRE_ESTREIA: m.pre_release_date,
        SINOPSE: m.synopsis,
        DIRETOR: m.director,
        ELENCO: m.cast,
        GENERO: m.genres,
        DURACAO: m.duration,
        IDADE: m.age_rating,
        ORIGEM: m.country_origin,
        POSTER:
          m.assets?.find((asset) => asset.type === 'cartaz')?.image ?? null,
      })),
  };
}

async function cinemas() {
  const [list, sheet] = await Promise.all([
    session<{ cinemas: ApiCinema[] }>('cinemas.json'),
    getSheets(),
  ]);
  return {
    cinemas: (list?.cinemas ?? []).map((c) => fill(c, sheet.cinemas[c.id])),
  };
}

async function cinema(id: string): Promise<ApiCinemaResponse | null> {
  const [body, sheet] = await Promise.all([
    session<ApiCinemaResponse>(`cinemas/${id}.json`),
    getSheets(),
  ]);
  return (
    body && {
      cinema: fill(body.cinema, sheet.cinemas[id]),
      showtimes: body.showtimes?.map((day) => ({
        ...day,
        movies: day.movies.map((m) => fill(m, sheet.filmes[m.id])),
      })),
    }
  );
}

/** A movie's sessions in the given cities, merged into one response. */
async function movieShowtimes(
  id: string,
  cities: string[]
): Promise<ApiShowtimesResponse | null> {
  const [sheet, ...bodies] = await Promise.all([
    getSheets(),
    ...cities.map((key) =>
      session<ApiShowtimesResponse>(`filmes/${id}/${key}.json`)
    ),
  ]);
  const found = bodies.filter((body) => body !== null);
  if (!found.length) return null;
  return {
    movie: fill(found[0].movie, sheet.filmes[id]),
    showtimes: found
      .flatMap((body) => body.showtimes)
      .map((day) => ({
        ...day,
        cinemas: day.cinemas.map((c) => fill<typeof c>(c, sheet.cinemas[c.id])),
      })),
  };
}

/** Keys of the cities where a movie has sessions. */
export async function movieCityKeys(id: string): Promise<string[]> {
  const body = await session<{ cities: { key: string }[] }>(
    `filmes/${id}/cidades.json`
  );
  return (body?.cities ?? []).map((city) => city.key);
}

interface CityFile {
  cinemas: number;
  movies: { id: number; sessions: number }[];
  today: {
    movie: number;
    title: string;
    cinema: number;
    cinema_name: string;
    time: string;
    room_id: number;
    room: string;
    language: string;
    format: string;
    imax: boolean;
  }[];
  date: string;
}

const LANGUAGES: Record<string, string> = {
  Dubbed: 'Dublado',
  Subtitled: 'Legendado',
  National: 'Nacional',
};

/** The city's file in the shape of the Grozze API's `/catalog/city-program`. */
async function cityProgram(uf: string, city: string) {
  const body = await session<CityFile>(`cidades/${cityKey(uf, city)}.json`);
  return {
    cinemas: body?.cinemas ?? 0,
    movies: Object.fromEntries(
      (body?.movies ?? []).map((m) => [String(m.id), m.sessions])
    ),
    // The whole day: the screen keeps the ones starting within the hour
    starting: (body?.today ?? []).map((s) => ({
      id: [s.movie, s.cinema, body!.date, s.room_id, s.time].join('|'),
      movie: String(s.movie),
      title: s.title,
      cinema: s.cinema_name,
      time: s.time,
      room: s.room,
      tech: [s.imax ? 'IMAX' : '', s.format].filter(Boolean).join(' '),
      lang: LANGUAGES[s.language] ?? s.language,
    })),
  };
}

/** Answers a catalog path (see `catalogGet`) from the sessions API. */
export async function previewCatalogGet(path: string): Promise<unknown> {
  // The build has no network: pages are filled in the browser
  if (typeof window === 'undefined') return null;
  const { pathname, searchParams } = new URL(path, 'https://copia.invalid');
  const id = pathname.split('/').pop()!;
  if (pathname === '/movies') return movies();
  if (pathname === '/movies/coming-soon') return comingSoon();
  if (pathname === '/cinemas') return cinemas();
  if (pathname.startsWith('/cinemas/')) return cinema(id);
  if (pathname.startsWith('/movies/showtimes/'))
    return movieShowtimes(id, searchParams.getAll('city'));
  if (pathname === '/city-program')
    return cityProgram(
      searchParams.get('uf') ?? '',
      searchParams.get('city') ?? ''
    );
  // No box-office ranking here: the home shows its own fallback
  if (pathname === '/cities') return { cities: [] };
  return null;
}
