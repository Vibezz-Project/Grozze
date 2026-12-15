import type { Cinema } from './types';
import type { LocationState } from '@/shared/lib/types';
import { normalize } from '@/shared/lib/text';

/** Active cinemas loaded from the catalog API. Filled by `setCinemas`. */
export const baseCinemas = new Map<string, Cinema>();

/**
 * Loads the cinemas fetched from the API into the synchronous resolvers
 * (`cinema`, `allCinemas`...). Not cleared first: cinemas registered from
 * showtimes stay resolvable.
 */
export function setCinemas(cinemas: Cinema[]) {
  for (const c of cinemas) baseCinemas.set(c.id, Object.freeze(c));
}

/** Adds cinemas seen in a showtimes response that the list did not include. */
export function registerCinemas(cinemas: Cinema[]) {
  for (const c of cinemas) {
    if (!baseCinemas.has(c.id)) baseCinemas.set(c.id, Object.freeze(c));
  }
}

export function cinema(id: string | undefined | null): Cinema | null {
  if (!id) return null;
  return baseCinemas.get(String(id)) || null;
}

export const allCinemas = () => [...baseCinemas.values()];

const EARTH_RADIUS_KM = 6371;

const toRadians = (degrees: number) => (degrees * Math.PI) / 180;

/** Great-circle (haversine) distance; `null` without a position or cinema coordinates. */
export function distanceKm(
  cinema: Cinema,
  position?: { lat: number; lng: number } | null
): number | null {
  if (!position || cinema.lat === null || cinema.lng === null) return null;
  const haversine =
    Math.sin(toRadians(cinema.lat - position.lat) / 2) ** 2 +
    Math.cos(toRadians(position.lat)) *
      Math.cos(toRadians(cinema.lat)) *
      Math.sin(toRadians(cinema.lng - position.lng) / 2) ** 2;
  return (
    EARTH_RADIUS_KM *
    2 *
    Math.atan2(Math.sqrt(haversine), Math.sqrt(1 - haversine))
  );
}

/** Stand-in distance that sorts cinemas without one after the located ones. */
const UNKNOWN_DISTANCE_KM = 999;

/** Saved cinemas first, then nearest, then by name. */
export function sortedCinemas(
  isCinemaSaved: (id: string) => boolean,
  coords?: { lat: number; lng: number } | null
): Cinema[] {
  return allCinemas().sort(
    (a, b) =>
      Number(isCinemaSaved(b.id)) - Number(isCinemaSaved(a.id)) ||
      (distanceKm(a, coords) ?? UNKNOWN_DISTANCE_KM) -
        (distanceKm(b, coords) ?? UNKNOWN_DISTANCE_KM) ||
      a.name.localeCompare(b.name)
  );
}

/** The user picked a city or allowed geolocation. */
export const hasLocation = (location: LocationState): boolean =>
  !!(location.city || location.coords);

/** Radius used when the location comes from the browser geolocation. */
const NEARBY_KM = 50;

/**
 * Whether a cinema belongs to the user's location: within `NEARBY_KM` of the
 * coordinates when geolocation is on, otherwise in the selected city and
 * state. Names are compared ignoring case and accents, since the catalog
 * spells some cities both ways. The API is nationwide, so lists are always
 * scoped.
 */
export function inLocation(c: Cinema, location: LocationState): boolean {
  const km = distanceKm(c, location.coords);
  if (km !== null) return km <= NEARBY_KM;
  return (
    normalize(c.city) === normalize(location.city) &&
    normalize(c.uf) === normalize(location.uf)
  );
}

/** Capital of each state, used when the user's own city has no sessions. */
const STATE_CAPITALS: Record<string, string> = {
  AC: 'Rio Branco',
  AL: 'Maceió',
  AM: 'Manaus',
  AP: 'Macapá',
  BA: 'Salvador',
  CE: 'Fortaleza',
  DF: 'Brasília',
  ES: 'Vitória',
  GO: 'Goiânia',
  MA: 'São Luís',
  MG: 'Belo Horizonte',
  MS: 'Campo Grande',
  MT: 'Cuiabá',
  PA: 'Belém',
  PB: 'João Pessoa',
  PE: 'Recife',
  PI: 'Teresina',
  PR: 'Curitiba',
  RJ: 'Rio de Janeiro',
  RN: 'Natal',
  RO: 'Porto Velho',
  RR: 'Boa Vista',
  RS: 'Porto Alegre',
  SC: 'Florianópolis',
  SE: 'Aracaju',
  SP: 'São Paulo',
  TO: 'Palmas',
};

/**
 * The capital of the user's state, as a location to fall back on; `null`
 * when the state is unknown or the user is already in its capital.
 */
export function capitalLocation(location: LocationState): LocationState | null {
  const uf = (location.uf || '').toUpperCase();
  const city = STATE_CAPITALS[uf];
  if (!city) return null;
  if (
    location.mode === 'manual' &&
    normalize(location.city) === normalize(city)
  ) {
    return null;
  }
  return { label: city, city, uf, mode: 'manual' };
}

/** Full state names, shown instead of the abbreviations the catalog uses. */
const STATE_NAMES: Record<string, string> = {
  AC: 'Acre',
  AL: 'Alagoas',
  AM: 'Amazonas',
  AP: 'Amapá',
  BA: 'Bahia',
  CE: 'Ceará',
  DF: 'Distrito Federal',
  ES: 'Espírito Santo',
  GO: 'Goiás',
  MA: 'Maranhão',
  MG: 'Minas Gerais',
  MS: 'Mato Grosso do Sul',
  MT: 'Mato Grosso',
  PA: 'Pará',
  PB: 'Paraíba',
  PE: 'Pernambuco',
  PI: 'Piauí',
  PR: 'Paraná',
  RJ: 'Rio de Janeiro',
  RN: 'Rio Grande do Norte',
  RO: 'Rondônia',
  RR: 'Roraima',
  RS: 'Rio Grande do Sul',
  SC: 'Santa Catarina',
  SE: 'Sergipe',
  SP: 'São Paulo',
  TO: 'Tocantins',
};

/** "SP" → "São Paulo" (the abbreviation itself when unknown). */
export const stateName = (uf: string): string => STATE_NAMES[uf] ?? uf;

/** A state (full name, plus the abbreviation used to match) and its cities. */
export interface LocationOption {
  uf: string;
  name: string;
  cities: string[];
}

/**
 * States with cinemas (all of them, or just `cinemas`), each with its
 * cities, both alphabetical. Cities spelled two ways ("Campos dos
 * Goytacazes" / "Campos Dos Goytacazes") appear once.
 */
export function locationOptions(
  cinemas: Cinema[] = allCinemas()
): LocationOption[] {
  const byUf = new Map<string, Map<string, string>>();
  for (const c of cinemas) {
    if (!c.uf || !c.city) continue;
    if (!byUf.has(c.uf)) byUf.set(c.uf, new Map());
    const cities = byUf.get(c.uf)!;
    if (!cities.has(normalize(c.city))) cities.set(normalize(c.city), c.city);
  }
  return [...byUf]
    .map(([uf, cities]) => ({
      uf,
      name: STATE_NAMES[uf] ?? uf,
      cities: [...cities.values()].sort((a, b) => a.localeCompare(b, 'pt-BR')),
    }))
    .sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
}

/** "São Paulo" → "SP"; also accepts the abbreviation itself. */
function stateUf(name: string | undefined): string {
  const wanted = normalize(name);
  if (!wanted) return '';
  return (
    Object.keys(STATE_NAMES).find(
      (uf) => normalize(uf) === wanted || normalize(STATE_NAMES[uf]) === wanted
    ) ?? ''
  );
}

/**
 * The city the site opens on, from the visitor's approximate place (IP):
 * their own municipality when the catalog has cinemas there; otherwise the
 * capital of their state, when the state has cinemas and its capital is one
 * of them; otherwise `null` (no city, as before). Names come back spelled as
 * the catalog spells them.
 */
export function startingCity(place: {
  city?: string;
  region?: string;
}): { city: string; uf: string } | null {
  const uf = stateUf(place.region);
  const cities = locationOptions().find((o) => o.uf === uf)?.cities;
  if (!cities?.length) return null;
  const find = (name: string | undefined) =>
    cities.find((city) => normalize(city) === normalize(name));
  const own = place.city && find(place.city);
  if (own) return { city: own, uf };
  const capital = find(STATE_CAPITALS[uf]);
  return capital ? { city: capital, uf } : null;
}

/** The cinema closest to `coords` (null when none has coordinates). */
export function nearestCinema(coords: {
  lat: number;
  lng: number;
}): Cinema | null {
  let nearest: Cinema | null = null;
  let best = Infinity;
  for (const c of allCinemas()) {
    const km = distanceKm(c, coords);
    if (km !== null && km < best) {
      best = km;
      nearest = c;
    }
  }
  return nearest;
}

/** City used when the user hasn't picked one: the biggest market. */
export const DEFAULT_CITY = { city: 'São Paulo', uf: 'SP' };

/**
 * The user's city as a name and state: the one picked, or with only the
 * browser geolocation, the city of the nearest cinema.
 */
export function locationCity(
  location: LocationState
): { city: string; uf: string } | null {
  if (location.city && location.uf)
    return { city: location.city, uf: location.uf };
  const near = location.coords && nearestCinema(location.coords);
  return near ? { city: near.city, uf: near.uf } : null;
}

/** Catalog id of a city (`GET /api/cities`), ignoring case and accents. */
export function cityIdOf(
  cities: { id: string; name: string; uf: string }[],
  place: { city: string; uf: string }
): string | null {
  const name = normalize(place.city);
  const uf = normalize(place.uf);
  return (
    cities.find((c) => normalize(c.name) === name && normalize(c.uf) === uf)
      ?.id ?? null
  );
}

/** Another city with cinemas, as offered by "Explorar cidades próximas". */
export interface NearbyCity {
  uf: string;
  city: string;
  /** From the user's city to that city's closest cinema. */
  km: number;
  cinemas: number;
}

const NEARBY_CITIES_LIMIT = 8;
const NEARBY_CITIES_MAX_KM = 200;

/**
 * The cities with cinemas closest to `location`, nearest first, without the
 * city itself. Distances start at the middle of the city's cinemas (or the
 * browser position when none of them has coordinates).
 */
export function nearbyCities(location: LocationState): NearbyCity[] {
  const key = (place: { uf?: string; city?: string }) =>
    `${normalize(place.uf)}|${normalize(place.city)}`;
  const here = key(location);
  const cinemas = allCinemas().filter((c) => c.uf && c.city);
  const locatedHere = cinemas.filter(
    (c) => key(c) === here && c.lat !== null && c.lng !== null
  );
  const average = (values: number[]) =>
    values.reduce((sum, value) => sum + value, 0) / values.length;
  const origin = locatedHere.length
    ? {
        lat: average(locatedHere.map((c) => c.lat!)),
        lng: average(locatedHere.map((c) => c.lng!)),
      }
    : location.coords;
  if (!origin) return [];

  const cities = new Map<string, NearbyCity>();
  for (const c of cinemas) {
    if (key(c) === here) continue;
    const city = cities.get(key(c)) ?? {
      uf: c.uf,
      city: c.city,
      km: Infinity,
      cinemas: 0,
    };
    city.cinemas += 1;
    // Cinemas without coordinates count, but don't give the distance
    city.km = Math.min(city.km, distanceKm(c, origin) ?? Infinity);
    cities.set(key(c), city);
  }
  return [...cities.values()]
    .filter((city) => city.km <= NEARBY_CITIES_MAX_KM)
    .sort((a, b) => a.km - b.km)
    .slice(0, NEARBY_CITIES_LIMIT);
}
