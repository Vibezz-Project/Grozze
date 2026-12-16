'use client';

import { useQuery } from '@tanstack/react-query';
import { CATALOG_CACHE_SECONDS, catalogGet } from '@/shared/api';
import { useAppStore } from '@/shared/store';
import { nowInSaoPaulo } from '@/shared/lib/date';
import type { CityProgram, StartingSession } from './api';
import { hasSessions } from './model';

/** Lists with fewer movies than this invite the user to nearby cities. */
export const FEW_CITY_MOVIES = 8;

/** Ids of the catalog movies (the ones lists can show) playing in the city. */
const catalogMovieIds = (program: CityProgram) =>
  new Set(Object.keys(program.movies).filter(hasSessions));

/**
 * The last city program fetched, kept in the browser: a city takes seconds
 * to load when the catalog is cold (one request per cinema), so the next
 * visit shows it at once and refreshes it in the background. One city only
 * (the user's), like the location it comes from.
 */
const SAVED_KEY = 'grozze-city-program';
/** Older saved programs aren't shown (sessions change during the day). */
const SAVED_MAX_AGE_MS = 6 * 60 * 60 * 1000;

interface SavedProgram {
  key: string;
  at: number;
  program: CityProgram;
}

const savedKey = (uf: string, city: string) => `${uf}|${city}`;

function readSaved(uf: string, city: string): SavedProgram | undefined {
  try {
    const saved = JSON.parse(
      localStorage.getItem(SAVED_KEY) || 'null'
    ) as SavedProgram | null;
    if (
      saved?.key === savedKey(uf, city) &&
      Date.now() - saved.at < SAVED_MAX_AGE_MS
    )
      return saved;
  } catch {
    // Blocked or corrupt storage: load from the network
  }
  return undefined;
}

function save(uf: string, city: string, program: CityProgram) {
  try {
    const saved: SavedProgram = {
      key: savedKey(uf, city),
      at: Date.now(),
      program,
    };
    localStorage.setItem(SAVED_KEY, JSON.stringify(saved));
  } catch {
    // Full or blocked storage: nothing to keep
  }
}

const fetchCityProgram = async (
  uf: string,
  city: string
): Promise<CityProgram> => {
  // Built and kept up to date by the Grozze API (one city at a time, every
  // hour), so it answers at once instead of reading each cinema here
  const params = new URLSearchParams({ uf, city });
  const program = await catalogGet<CityProgram>(`/city-program?${params}`);
  if (!program) throw new Error('Programação da cidade indisponível.');
  // Only the user's city (the nearby-cities dialog loads others)
  const { location } = useAppStore.getState();
  if (location.uf === uf && location.city === city) save(uf, city, program);
  return program;
};

/**
 * The query options every user of a city's program shares (one request
 * serves the lists and "Começando agora"), starting from the saved copy.
 */
function cityProgramBase(uf: string, city: string) {
  return {
    queryKey: ['city-program', uf, city],
    queryFn: () => fetchCityProgram(uf, city),
    initialData: () => readSaved(uf, city)?.program,
    // Its age, so a saved copy is refreshed right away
    initialDataUpdatedAt: () => readSaved(uf, city)?.at,
    staleTime: CATALOG_CACHE_SECONDS * 1000,
  };
}

/** Query for one city's movies (see the API's `/catalog/city-program`), as a Set of ids. */
export function cityProgramQuery(uf: string, city: string) {
  return { ...cityProgramBase(uf, city), select: catalogMovieIds };
}

/** Sessions of the city starting within the next hour. */
const STARTING_WITHIN_MINUTES = 60;

/** Today's sessions in the user's city that start in the next 60 minutes. */
export function useStartingSessions() {
  const uf = useAppStore((s) => s.location.uf) ?? '';
  const city = useAppStore((s) => s.location.city) ?? '';
  return useQuery({
    ...cityProgramBase(uf, city),
    select: (program: CityProgram): StartingSession[] => {
      const { hour, minute } = nowInSaoPaulo();
      const now = Number(hour) * 60 + Number(minute);
      return (program.starting ?? []).filter((session) => {
        const at =
          Number(session.time.slice(0, 2)) * 60 + Number(session.time.slice(3));
        return at >= now && at - now <= STARTING_WITHIN_MINUTES;
      });
    },
    enabled: !!(uf && city),
  });
}

/**
 * The movies playing in the city the user picked (or the one their position
 * pointed to). `movieIds` is `null` when there's nothing to filter by: no
 * city yet, or the program couldn't be loaded (lists stay nationwide rather
 * than empty).
 */
export function useCityProgram() {
  const uf = useAppStore((s) => s.location.uf) ?? '';
  const city = useAppStore((s) => s.location.city) ?? '';
  const scoped = !!(uf && city);
  const query = useQuery({ ...cityProgramQuery(uf, city), enabled: scoped });
  const movieIds = query.data ?? null;
  const count = movieIds?.size ?? 0;
  return {
    /** The city the lists are scoped to; '' without one. */
    city: scoped ? city : '',
    /** Waiting for the city's program (show placeholders, not the national list). */
    loading: scoped && query.isPending,
    movieIds,
    /** Movies of the catalog with sessions in the city. */
    count,
    /** Few (or no) movies in the city: worth suggesting nearby ones. */
    few: !!movieIds && count < FEW_CITY_MOVIES,
  };
}
