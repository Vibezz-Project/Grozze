'use client';

import { useMemo, useState } from 'react';
import { useSearchParams } from 'next/navigation';
import { setUrlParam } from '@/shared/lib/route';
import { normalize } from '@/shared/lib/text';
import { hasSessions, status, useCityProgram } from '@/entities/movie';
import { useAppStore } from '@/shared/store';
import { movieList } from '../lib';
import { MovieCard } from './MovieCard';
import { MovieCardSkeleton } from './MovieCardSkeleton';
import { NearbyCitiesCta } from './NearbyCitiesCta';
import { Rail } from './Rail';
import { Chip, EmptyState, TextLink, Icon } from '@/shared/ui';

/** Status filter chips as [status value, label]. */
const STATUS_OPTIONS: [string, string][] = [
  ['all', 'Todos'],
  ['now', 'Em cartaz'],
  ['presale', 'Pré-venda'],
  ['soon', 'Em breve'],
];

/**
 * The movie list. The status filter (`?status=`) and the search (`?q=`)
 * live in the URL: links can open it filtered, and the back button and a
 * reload keep what the user picked.
 */
export function CatalogApp() {
  const searchParams = useSearchParams();
  const content = useAppStore((s) => s.content);
  const openDialog = useAppStore((s) => s.openDialog);
  const cityProgram = useCityProgram();
  const cityMovieIds = cityProgram.movieIds;
  const filmStatus = searchParams.get('status') ?? 'all';
  // Typed text stays local (the URL follows it) so the caret never jumps
  const [query, setQueryState] = useState(() => searchParams.get('q') ?? '');
  const setQuery = (value: string) => {
    setQueryState(value);
    setUrlParam('q', value.trim());
  };
  const setFilmStatus = (value: string) => setUrlParam('status', value, 'all');

  const list = useMemo(() => {
    const normalizedQuery = normalize(query);
    return movieList(content).filter((film) => {
      // Only movies with sessions in the user's city (once its program is
      // in); announced releases have no sessions yet, so they show anywhere
      if (cityMovieIds && hasSessions(film.id) && !cityMovieIds.has(film.id))
        return false;
      const matchesQuery =
        !normalizedQuery ||
        normalize(film.t + ' ' + film.genre).includes(normalizedQuery);
      const matchesStatus = filmStatus === 'all' || status(film) === filmStatus;
      return matchesQuery && matchesStatus;
    });
  }, [query, filmStatus, content, cityMovieIds]);

  return (
    <div className="page pt-[120px] max-sm:pt-[101px] pb-13 min-h-[65vh]">
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto">
        <header className="mb-6.5">
          <h1 className="text-[48px] max-sm:text-[38px] -tracking-[0.05em] leading-[1.05] mb-3">
            Filmes
          </h1>
          {cityProgram.city && (
            <p className="text-muted text-sm m-0 flex items-center gap-1.5 flex-wrap">
              <Icon name="pin" className="w-4 h-4 text-lime" />
              Com sessões em{' '}
              <strong className="text-app-text">{cityProgram.city}</strong>
              <span aria-hidden>·</span>
              <TextLink onClick={() => openDialog('location')}>
                Trocar cidade
              </TextLink>
            </p>
          )}
        </header>
        <div className="flex gap-4 items-center flex-wrap mb-5 max-sm:block">
          <label className="flex items-center gap-2.5 flex-1 min-w-[260px] min-h-[52px] rounded-2xl border border-line bg-surface px-4 max-sm:min-h-12 max-sm:mb-2.5">
            <Icon name="search" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              data-track-search="catalog"
              placeholder="Buscar filme ou gênero"
              aria-label="Buscar filme ou gênero"
              className="min-w-0 w-full text-app-text border-0 outline-none bg-transparent text-base h-[50px] max-sm:h-[46px]"
            />
          </label>
          <Rail
            className="flex-none w-auto max-sm:w-full"
            data-filter-group="status"
          >
            {STATUS_OPTIONS.map(([value, label]) => (
              <Chip
                key={value}
                active={filmStatus === value}
                onClick={() => setFilmStatus(value)}
              >
                {label}
              </Chip>
            ))}
          </Rail>
        </div>
        {cityProgram.few && (
          <NearbyCitiesCta
            city={cityProgram.city}
            count={cityProgram.count}
            className="mb-5"
          />
        )}
        <div className="text-[13px] text-muted mb-4">
          {cityProgram.loading
            ? 'Buscando filmes na sua cidade…'
            : `${list.length} ${list.length === 1 ? 'filme' : 'filmes'}`}
        </div>
        {cityProgram.loading ? (
          <div
            aria-hidden
            className="grid grid-cols-6 max-lg:grid-cols-5 max-md:grid-cols-4 max-sm:grid-cols-2 gap-x-4 gap-y-6 max-sm:gap-x-3.5 max-sm:gap-y-5.5"
          >
            {Array.from({ length: 12 }, (_, index) => (
              <MovieCardSkeleton key={index} />
            ))}
          </div>
        ) : cityMovieIds?.size === 0 ? null : list.length ? (
          <div
            className="grid grid-cols-6 max-lg:grid-cols-5 max-md:grid-cols-4 max-sm:grid-cols-2 gap-x-4 gap-y-6 max-sm:gap-x-3.5 max-sm:gap-y-5.5"
            data-list-id="catalog"
            data-list-name="Filmes em cartaz"
          >
            {list.map((film) => (
              <MovieCard key={film.id} m={film} />
            ))}
          </div>
        ) : (
          <EmptyState title="Nenhum filme encontrado">
            <p>Tente outro título ou remova um filtro.</p>
            <TextLink
              onClick={() => {
                setQuery('');
                setFilmStatus('all');
              }}
            >
              Limpar busca e filtros
            </TextLink>
          </EmptyState>
        )}
      </div>
    </div>
  );
}
