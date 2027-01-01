import {
  allCinemas,
  type Cinema,
  capitalLocation,
  inLocation,
} from '@/entities/cinema';
import {
  type ApiShowtimesResponse,
  catalogGet,
  cityKey,
  movieCityKeys,
} from '@/shared/api';
import { nowInSaoPaulo } from '@/shared/lib/date';
import type { LocationState } from '@/shared/lib/types';
import { toShowtimes } from './api';
import type { Showtime } from './types';

type Showtimes = { rows: Showtime[]; cinemas: Cinema[] };

const NONE: Showtimes = { rows: [], cinemas: [] };

async function inCities(id: string, keys: string[]): Promise<Showtimes> {
  if (!keys.length) return NONE;
  const params = new URLSearchParams(keys.map((key) => ['city', key]));
  const body = await catalogGet<ApiShowtimesResponse>(
    `/movies/showtimes/${id}?${params}`
  );
  return body ? toShowtimes(body) : NONE;
}

/** Whether any session is still ahead (files carry the whole day). */
function hasOpen({ rows }: Showtimes): boolean {
  const now = nowInSaoPaulo();
  const time = `${now.hour}:${now.minute}`;
  return rows.some(
    (row) => row.date > now.date || (row.date === now.date && row.time >= time)
  );
}

/** Keys of the cities the location covers: the one picked, or all nearby. */
export function locationCityKeys(location: LocationState): string[] {
  if (location.coords) {
    const near = allCinemas().filter((c) => inLocation(c, location));
    return [...new Set(near.map((c) => cityKey(c.uf, c.city)))].sort();
  }
  return location.city && location.uf
    ? [cityKey(location.uf, location.city)]
    : [];
}

/**
 * A movie's sessions where the user is, one small file per city instead of
 * the whole country. With none there, the state capital's; with none there
 * either, another city's, so the page can say it plays elsewhere.
 */
export async function getMovieShowtimesNear(
  id: string,
  keys: string[],
  location: LocationState
): Promise<Showtimes> {
  if (!/^\d+$/.test(id) || !keys.length) return NONE;
  // One city: straight to its file. Several: only those showing the movie
  const wanted =
    keys.length === 1
      ? keys
      : (await movieCityKeys(id)).filter((key) => keys.includes(key));
  const local = await inCities(id, wanted);
  if (hasOpen(local)) return local;

  const capital = capitalLocation(location);
  if (capital?.city && capital.uf) {
    const there = await inCities(id, [cityKey(capital.uf, capital.city)]);
    if (hasOpen(there)) return there;
  }
  const elsewhere = (await movieCityKeys(id)).find(
    (key) => !keys.includes(key)
  );
  return elsewhere ? inCities(id, [elsewhere]) : NONE;
}
