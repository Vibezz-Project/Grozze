'use client';

import Link from 'next/link';
import { useMemo } from 'react';
import { useSearchParams } from 'next/navigation';
import { allMovies, type Movie, movieHref } from '@/entities/movie';
import {
  addDays,
  MONTH_NAMES,
  nowInSaoPaulo,
  validDate,
} from '@/shared/lib/date';
import { setUrlParam } from '@/shared/lib/route';
import { normalize, unique } from '@/shared/lib/text';
import { useAppStore } from '@/shared/store';
import { Icon, inputClass } from '@/shared/ui';

/**
 * Board columns: the distributors with the most releases, by slug (see
 * `distributorSlug`). Any other distributor goes to "Independentes"; movies
 * the catalog gives no distributor to, to "A definir".
 */
const COLUMNS = [
  { key: 'disney', label: 'Disney' },
  { key: 'paramount', label: 'Paramount' },
  { key: 'sony', label: 'Sony' },
  { key: 'universal', label: 'Universal' },
  { key: 'warner', label: 'Warner' },
  { key: 'diamond', label: 'Diamond' },
  { key: 'downtown', label: 'Downtown' },
  { key: 'imagem-filmes', label: 'Imagem' },
  { key: 'paris', label: 'Paris' },
  { key: 'independentes', label: 'Independentes' },
  { key: 'a-definir', label: 'A definir' },
] as const;

type ColumnKey = (typeof COLUMNS)[number]['key'];

const MAIN_KEYS = new Set<string>(COLUMNS.slice(0, -2).map((c) => c.key));

const columnOf = (m: Movie): ColumnKey =>
  MAIN_KEYS.has(m.dist)
    ? (m.dist as ColumnKey)
    : m.dist
      ? 'independentes'
      : 'a-definir';

/** Filters of the board (`?filtro=`). */
const FILTERS: Record<string, { label: string; test: (m: Movie) => boolean }> =
  {
    nacional: {
      label: 'Nacional',
      test: (m) => normalize(m.country).includes('brasil'),
    },
    estrangeiro: {
      label: 'Estrangeiro',
      test: (m) => !!m.country && !normalize(m.country).includes('brasil'),
    },
    animacao: {
      label: 'Animação',
      test: (m) => normalize(m.genre).includes('animacao'),
    },
  };

const isNational = FILTERS.nacional.test;
const isAnimation = FILTERS.animacao.test;

/**
 * Release week: Thursday (when movies open in Brazil) to Wednesday. The
 * Thursday on or before the date.
 */
function weekOf(date: string): string {
  const weekday = new Date(`${date}T12:00:00Z`).getUTCDay();
  return addDays(date, -((weekday - 4 + 7) % 7));
}

/** "2026-12-03" → "03/12". */
const shortDate = (date: string) => `${date.slice(8)}/${date.slice(5, 7)}`;

const monthName = (date: string) => MONTH_NAMES[Number(date.slice(5, 7)) - 1];

/** One row of the CSV export, quoted for spreadsheets. */
const csvRow = (cells: string[]) =>
  cells.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(';');

/**
 * Release board ("quadro de lançamentos"): one row per release week, one
 * column per distributor, filtered by year, kind and title (all in the
 * URL). Phones get the same weeks as a list.
 */
export function CalendarApp() {
  const content = useAppStore((s) => s.content);
  const today = nowInSaoPaulo().date;
  const thisWeek = weekOf(today);

  // Only movies the catalog gives a release date: without one, `releaseDate`
  // is just the first session (today for most of them), not a release
  const movies = useMemo(
    () =>
      allMovies(content).filter(
        (m) => validDate(m.releaseDate) && validDate(m.originalRelease)
      ),
    [content]
  );
  const years = useMemo(
    () => unique(movies.map((m) => m.releaseDate.slice(0, 4))).sort(),
    [movies]
  );

  const searchParams = useSearchParams();
  const pickedYear = searchParams.get('ano') ?? '';
  const defaultYear = years.includes(today.slice(0, 4))
    ? today.slice(0, 4)
    : years[0] || today.slice(0, 4);
  const year = years.includes(pickedYear) ? pickedYear : defaultYear;
  const pickedFilter = searchParams.get('filtro') ?? '';
  const filter = FILTERS[pickedFilter] ? pickedFilter : '';
  const query = searchParams.get('q') ?? '';

  const shown = useMemo(() => {
    const term = normalize(query.trim());
    return movies.filter(
      (m) =>
        m.releaseDate.startsWith(year) &&
        (!filter || FILTERS[filter].test(m)) &&
        (!term ||
          normalize(`${m.t} ${m.originalTitle} ${m.distLabel}`).includes(term))
    );
  }, [movies, year, filter, query]);

  // Week → column → movies (alphabetical)
  const weeks = useMemo(() => {
    const byWeek = new Map<string, Map<ColumnKey, Movie[]>>();
    for (const m of shown) {
      const week = weekOf(m.releaseDate);
      const columns = byWeek.get(week) ?? new Map<ColumnKey, Movie[]>();
      const column = columnOf(m);
      columns.set(column, [...(columns.get(column) ?? []), m]);
      byWeek.set(week, columns);
    }
    for (const columns of byWeek.values())
      for (const list of columns.values())
        list.sort((a, b) => a.t.localeCompare(b.t, 'pt-BR'));
    // The current week stays on the board (empty) while nothing narrows it
    if (!filter && !query && thisWeek.startsWith(year) && !byWeek.has(thisWeek))
      byWeek.set(thisWeek, new Map());
    return [...byWeek.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [shown, filter, query, thisWeek, year]);

  // "A definir" only when some movie has no distributor
  const columns = COLUMNS.filter(
    (column) =>
      column.key !== 'a-definir' ||
      weeks.some(([, byColumn]) => byColumn.has('a-definir'))
  );

  /** Scrolls the visible board (table or list) to the current week. */
  const scrollToThisWeek = () => {
    for (const row of document.querySelectorAll<HTMLElement>(
      `[data-week="${thisWeek}"]`
    )) {
      if (row.offsetParent)
        row.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };
  const goToThisWeek = () => {
    if (year === thisWeek.slice(0, 4)) return scrollToThisWeek();
    setUrlParam('ano', '', defaultYear);
    // After the board of this year renders
    setTimeout(scrollToThisWeek, 50);
  };

  const exportCsv = () => {
    const lines = [
      csvRow([
        'Semana',
        'Estreia',
        'Filme',
        'Título original',
        'Distribuidora',
        'País',
        'Gênero',
      ]),
      ...weeks.flatMap(([week, byColumn]) =>
        columns.flatMap((column) =>
          (byColumn.get(column.key) ?? []).map((m) =>
            csvRow([
              shortDate(week),
              shortDate(m.releaseDate),
              m.t,
              m.originalTitle || '',
              m.distLabel,
              m.country || '',
              m.genre,
            ])
          )
        )
      ),
    ];
    // BOM: Excel reads the accents as UTF-8
    const blob = new Blob(['﻿' + lines.join('\r\n')], {
      type: 'text/csv;charset=utf-8',
    });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `calendario-de-estreias-${year}.csv`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  const total = shown.length;
  const selectClass = `${inputClass} w-auto! min-w-[150px]`;

  return (
    <div className="page pt-[120px] max-sm:pt-[101px] pb-13 min-h-[65vh]">
      <div className="w-[min(1440px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto">
        <header className="mb-5">
          <p className="text-[11px] tracking-[0.17em] uppercase font-extrabold text-lime mb-2">
            Quadro de lançamentos
          </p>
          <h1 className="text-[48px] max-sm:text-[38px] -tracking-[0.05em] leading-[1.05] m-0">
            Calendário de estreias
          </h1>
        </header>

        <form
          role="search"
          className="flex flex-wrap items-center gap-2.5 mb-3"
          data-filter-group="calendar"
          onSubmit={(event) => event.preventDefault()}
        >
          <label className="sr-only" htmlFor="calendar-year">
            Ano
          </label>
          <select
            id="calendar-year"
            data-filter-type="year"
            className={selectClass}
            value={year}
            onChange={(event) =>
              setUrlParam('ano', event.target.value, defaultYear)
            }
          >
            {years.map((option) => (
              <option key={option} value={option}>
                {option}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="calendar-filter">
            Filtro
          </label>
          <select
            id="calendar-filter"
            data-filter-type="calendar_filter"
            className={selectClass}
            value={filter}
            onChange={(event) => setUrlParam('filtro', event.target.value)}
          >
            <option value="">Todos os filmes</option>
            {Object.entries(FILTERS).map(([key, option]) => (
              <option key={key} value={key}>
                {option.label}
              </option>
            ))}
          </select>
          <label className="sr-only" htmlFor="calendar-search">
            Buscar
          </label>
          <input
            id="calendar-search"
            type="search"
            className={`${inputClass} flex-1 min-w-[180px] max-w-[320px] max-sm:max-w-none`}
            placeholder="Buscar filme ou distribuidora"
            data-track-search="calendar"
            value={query}
            onChange={(event) => setUrlParam('q', event.target.value)}
          />
          <div className="flex gap-2 ml-auto max-sm:ml-0 max-sm:w-full">
            <button
              type="button"
              onClick={goToThisWeek}
              data-track="calendar_action"
              data-track-action="this_week"
              className="min-h-11 px-4 rounded-full border border-lime/40 text-lime text-sm font-bold inline-flex items-center gap-2 hover:bg-lime-soft press max-sm:flex-1 max-sm:justify-center"
            >
              <Icon name="clock" className="w-4 h-4" /> Semana atual
            </button>
            <button
              type="button"
              onClick={exportCsv}
              data-track="calendar_action"
              data-track-action="export_csv"
              disabled={!total}
              className="min-h-11 px-4 rounded-full border border-line text-sm font-bold inline-flex items-center gap-2 hover:border-lime/50 press disabled:opacity-40 max-sm:flex-1 max-sm:justify-center"
            >
              Exportar planilha
            </button>
          </div>
        </form>

        <p className="text-[13px] text-muted mb-4">
          {total
            ? `${total} ${total === 1 ? 'estreia' : 'estreias'} em ${year} · semanas de quinta a quarta.`
            : 'Nenhuma estreia encontrada com esses filtros.'}
        </p>

        {/* Wide screens: the board, scrolling inside with the header row and
            the week column pinned */}
        <div className="max-md:hidden border border-line rounded-app overflow-auto max-h-[calc(100dvh-170px)] bg-surface">
          <table className="border-separate border-spacing-0 w-full min-w-[1180px] text-left">
            <thead>
              <tr>
                <th
                  scope="col"
                  className="sticky top-0 left-0 z-30 bg-lime text-[#081004] text-xs uppercase tracking-[0.1em] font-extrabold px-3 py-3 w-[104px]"
                >
                  Estreia
                </th>
                {columns.map((column) => (
                  <th
                    key={column.key}
                    scope="col"
                    className="sticky top-0 z-20 bg-surface2 border-b border-line text-[11px] uppercase tracking-[0.1em] font-extrabold text-[#dce3dc] px-2.5 py-3 text-center"
                  >
                    {MAIN_KEYS.has(column.key) ? (
                      <Link
                        href={`/distribuidora/${column.key}`}
                        className="hover:text-lime"
                      >
                        {column.label}
                      </Link>
                    ) : (
                      column.label
                    )}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {weeks.map(([week, byColumn]) => {
                const current = week === thisWeek;
                return (
                  <tr key={week} data-week={week}>
                    <th
                      scope="row"
                      className={`sticky left-0 z-10 align-top px-3 py-3 border-b border-line ${
                        current ? 'bg-[#1a2a10]' : 'bg-surface'
                      }`}
                    >
                      <span className="block text-[34px] leading-none font-extrabold tabular-nums -tracking-[0.04em]">
                        {week.slice(8)}
                      </span>
                      <span className="block text-xs text-muted mt-1">
                        {monthName(week)}
                      </span>
                      {current && (
                        <span className="block mt-1.5 text-[10px] uppercase tracking-[0.12em] font-extrabold text-lime">
                          Semana atual
                        </span>
                      )}
                    </th>
                    {columns.map((column) => (
                      <td
                        key={column.key}
                        className={`align-top border-b border-l border-line/60 px-2.5 py-3 min-w-[104px] ${
                          current ? 'bg-lime-soft' : ''
                        }`}
                      >
                        <div className="grid gap-3">
                          {(byColumn.get(column.key) ?? []).map((m) => (
                            <BoardEntry key={m.id} m={m} week={week} />
                          ))}
                        </div>
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Phones: the same weeks as a list */}
        <div className="md:hidden grid gap-4">
          {weeks.map(([week, byColumn]) => {
            const current = week === thisWeek;
            const list = columns.flatMap((column) =>
              (byColumn.get(column.key) ?? []).map((m) => ({ m, column }))
            );
            return (
              <section
                key={week}
                data-week={week}
                className={`border rounded-2xl p-4 scroll-mt-[96px] ${
                  current
                    ? 'border-lime/50 bg-lime-soft'
                    : 'border-line bg-surface'
                }`}
              >
                <h2 className="flex items-baseline gap-2 m-0 mb-3">
                  <span className="text-[28px] leading-none font-extrabold tabular-nums">
                    {week.slice(8)}
                  </span>
                  <span className="text-sm text-muted">{monthName(week)}</span>
                  {current && (
                    <span className="ml-auto text-[10px] uppercase tracking-[0.12em] font-extrabold text-lime">
                      Semana atual
                    </span>
                  )}
                </h2>
                {list.length ? (
                  <ul className="m-0 p-0 list-none grid gap-3">
                    {list.map(({ m, column }) => (
                      <li key={m.id} className="border-t border-line/60 pt-3">
                        <BoardEntry m={m} week={week} />
                        <span className="block text-[11px] uppercase tracking-[0.1em] font-bold text-faint mt-1">
                          {column.key === 'independentes'
                            ? m.distLabel
                            : column.key === 'a-definir'
                              ? 'Distribuidora a definir'
                              : column.label}
                        </span>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="m-0 text-sm text-muted">
                    Sem estreias nesta semana.
                  </p>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

/** A release on the board: title, original title, date when off-Thursday, tags. */
function BoardEntry({ m, week }: { m: Movie; week: string }) {
  const tags = [
    isNational(m) && 'Nacional',
    isAnimation(m) && 'Animação',
  ].filter(Boolean) as string[];
  return (
    <div className="min-w-0">
      <Link
        href={movieHref(m.id)}
        className="block text-[13px] font-bold leading-snug text-[#eef2ee] hover:text-lime transition-colors"
      >
        {/* Opens on another day of the week (a special screening) */}
        {m.releaseDate !== week && (
          <span className="text-lime">({shortDate(m.releaseDate)}) </span>
        )}
        {m.t}
      </Link>
      {m.originalTitle && (
        <span className="block text-[11px] text-muted leading-snug mt-0.5">
          ({m.originalTitle})
        </span>
      )}
      {tags.length > 0 && (
        <span className="flex flex-wrap gap-1 mt-1">
          {tags.map((tag) => (
            <span
              key={tag}
              className="text-[10px] font-bold uppercase tracking-[0.08em] text-lime bg-lime-soft rounded px-1.5 py-0.5"
            >
              {tag}
            </span>
          ))}
        </span>
      )}
    </div>
  );
}
