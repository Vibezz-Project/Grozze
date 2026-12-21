'use client';

import Link from 'next/link';
import { useEffect, useMemo, useState } from 'react';
import { track } from '@/shared/lib/analytics';
import {
  allMovies,
  movieHref,
  statusLabel,
  type Movie,
} from '@/entities/movie';
import { dateLabel } from '@/shared/lib/date';
import { normalize } from '@/shared/lib/text';
import { inLocation, sortedCinemas, type Cinema } from '@/entities/cinema';
import { useAppStore, useIsSaved } from '@/shared/store';
import { Icon } from '@/shared/ui';

const MAX_MOVIE_RESULTS = 7;
const MAX_CINEMA_RESULTS = 4;

/** "Pinheiros, São Paulo" — tells apart cinemas of the same name. */
const cinemaPlace = (c: Cinema) =>
  [c.neighborhood, c.city].filter(Boolean).join(', ');

/**
 * Catalog search over movies (title + genre) and cinemas (name, address,
 * neighborhood and city; the user's city first).
 * Inside a distributor hub (`scope`) only that distributor's movies are
 * searched and cinemas are left out.
 */
export function SearchDialog({ scope }: { scope?: string | null }) {
  const [query, setQuery] = useState('');
  const content = useAppStore((s) => s.content);
  const cinemaSaved = useIsSaved('cinema');
  const location = useAppStore((s) => s.location);

  const { movies, cinemas } = useMemo(() => {
    const normalizedQuery = normalize(query);
    const matchingMovies = allMovies(content)
      .filter(
        (movie) =>
          (!scope || movie.dist === scope) &&
          normalize(movie.t + ' ' + movie.genre).includes(normalizedQuery)
      )
      .slice(0, MAX_MOVIE_RESULTS);
    const matchingCinemas = scope
      ? []
      : sortedCinemas(cinemaSaved, location.coords)
          .filter((cinema) =>
            normalize(
              [
                cinema.name,
                cinema.address,
                cinema.neighborhood,
                cinema.city,
              ].join(' ')
            ).includes(normalizedQuery)
          )
          // Stable sort: the user's city first, the rest in the same order
          .sort(
            (a, b) =>
              Number(inLocation(b, location)) - Number(inLocation(a, location))
          )
          .slice(0, MAX_CINEMA_RESULTS);
    return { movies: matchingMovies, cinemas: matchingCinemas };
  }, [query, scope, content, cinemaSaved, location]);

  const hasResults = movies.length || cinemas.length;

  // `search` once the visitor stops typing for a second (not per letter)
  const term = query.trim();
  const resultCount = movies.length + cinemas.length;
  useEffect(() => {
    if (term.length < 2) return;
    const timer = window.setTimeout(
      () =>
        track('search', {
          search_term: term.slice(0, 100),
          search_results: resultCount,
          search_scope: scope || 'site',
        }),
      1000
    );
    return () => window.clearTimeout(timer);
  }, [term, resultCount, scope]);

  return (
    <div>
      <h2 className="text-[34px] leading-[1.08] tracking-tight m-0 mb-4 pr-10">
        Buscar
      </h2>
      <label className="flex items-center gap-2.5 flex-1 min-w-0 min-h-[52px] rounded-2xl border border-line bg-surface px-4">
        <Icon name="search" />
        {/* The search dialog opens ready to type */}
        <input
          // eslint-disable-next-line jsx-a11y/no-autofocus
          autoFocus
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Filme, cinema ou bairro"
          aria-label="Buscar em todo o catálogo"
          className="min-w-0 w-full text-app-text border-0 outline-none bg-transparent text-base h-[50px]"
        />
      </label>
      {/* Clicks on results are `select_item`; no list view per keystroke */}
      <div
        className="mt-4"
        data-list-id="search_results"
        data-list-name="Busca"
        data-list-view="off"
      >
        {!hasResults && (
          <p className="text-muted">Nenhum resultado encontrado.</p>
        )}
        {movies.length > 0 && <ResultGroup>Filmes</ResultGroup>}
        {movies.map((movie) => (
          <MovieResult key={movie.id} movie={movie} scope={scope} />
        ))}
        {cinemas.length > 0 && <ResultGroup>Cinemas</ResultGroup>}
        {cinemas.map((cinema) => (
          <Link
            key={cinema.id}
            className="block mb-1.5 p-4 rounded-2xl border border-line bg-surface2"
            href={`/cinema/${cinema.id}`}
            data-item-id={cinema.id}
            data-item-name={cinema.name}
            data-item-type="cinema"
            data-item-category={cinema.network || undefined}
            data-item-brand={cinema.city || undefined}
          >
            <strong className="block">{cinema.name}</strong>
            <small className="text-muted text-xs mt-1.5 block">
              {['Cinema', cinemaPlace(cinema)].filter(Boolean).join(' · ')}
            </small>
          </Link>
        ))}
      </div>
    </div>
  );
}

function ResultGroup({ children }: { children: string }) {
  return (
    <h3 className="text-[11px] tracking-[0.17em] uppercase font-extrabold text-lime mt-4 mb-2 first:mt-0">
      {children}
    </h3>
  );
}

function MovieResult({
  movie,
  scope,
}: {
  movie: Movie;
  scope?: string | null;
}) {
  const label = statusLabel(movie);
  return (
    <Link
      className="block mb-1.5 p-4 rounded-2xl border border-line bg-surface2"
      href={movieHref(movie.id, scope)}
      data-item-id={movie.id}
      data-item-name={movie.t}
      data-item-type="movie"
      data-item-category={movie.genre?.split(',')[0]?.trim() || undefined}
      data-item-brand={movie.distLabel || undefined}
    >
      <strong className="block">{movie.t}</strong>
      <small className="text-muted text-xs mt-1.5 block">
        {[label, dateLabel(movie.releaseDate)].filter(Boolean).join(' · ')}
      </small>
    </Link>
  );
}
