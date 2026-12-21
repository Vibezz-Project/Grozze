'use client';

import Link from 'next/link';
import { useMemo, useState, type ReactNode } from 'react';
import {
  capitalLocation,
  cinema,
  hasLocation,
  inLocation,
} from '@/entities/cinema';
import { normalize } from '@/shared/lib/text';
import { useGzSessionsView } from '@/shared/lib/useGzSessionsView';
import { locationLabel } from '@/shared/lib/location';
import type { LocationState } from '@/shared/lib/types';
import { dateLabel, nowInSaoPaulo, validDate } from '@/shared/lib/date';
import {
  defaultFilmState,
  type FilterOption,
  filterGroupOptions,
  filterRows,
  movieDates,
  type SessionFilterState,
} from '../lib';
import { useAppStore, useIsSaved } from '@/shared/store';
import {
  type Movie,
  type Showtime,
  useMovieShowtimesQuery,
} from '@/entities/movie';
import { FilmLoader, HeartButton, Icon, TextLink } from '@/shared/ui';
import { Rail } from './Rail';
import { DateButton, openShowtimes, RoomBlocks } from './SessionTimes';

type FilterChangeHandler = (
  key: keyof SessionFilterState,
  value: string
) => void;

type ShowtimesQuery = ReturnType<typeof useMovieShowtimesQuery>;

/** Value that means "no restriction" for a filter group. */
const ALL_OPTION = 'Todos';

/** Sidebar filter groups, rendered in this order. */
const FILTER_GROUPS: {
  filterKey: 'tech' | 'lang' | 'cinema';
  label: string;
}[] = [
  { filterKey: 'tech', label: 'Experiência' },
  { filterKey: 'lang', label: 'Idioma' },
  { filterKey: 'cinema', label: 'Cinema' },
];

/** Groups showtimes by theater id, preserving the order of first appearance. */
function groupByTheater(showtimes: Showtime[]) {
  const groups = new Map<string, Showtime[]>();
  showtimes.forEach((showtime) => {
    if (!groups.has(showtime.theater)) groups.set(showtime.theater, []);
    groups.get(showtime.theater)!.push(showtime);
  });
  return groups;
}

function CinemaSessionsBlock({
  cid,
  rows,
  scope,
}: {
  cid: string;
  rows: Showtime[];
  scope?: string | null;
}) {
  const preferences = useAppStore((s) => s.profile()?.preferences);
  const theater = cinema(cid);
  return (
    <article className="py-5.5 first:pt-2.5 border-t border-line first:border-0">
      <div className="flex justify-between items-start gap-4 max-sm:gap-2.5">
        <h3 className="min-w-0 break-words text-[23px] max-sm:text-[19px] leading-[1.15] -tracking-[0.03em] m-0 mb-1.5">
          {theater?.name || 'Cinema'}
        </h3>
        <div className="flex items-center gap-2.5 max-sm:gap-1.5 shrink-0">
          <HeartButton kind="cinema" id={cid} label={theater?.name} path="" />
          {!scope && (
            // On phones only the arrow shows (a 44px target), so the name
            // keeps the width
            <Link
              className="min-h-11 text-xs inline-flex items-center justify-center gap-1 text-[#dce3dc] hover:text-lime max-sm:w-11 max-sm:rounded-full max-sm:border max-sm:border-line"
              href={`/cinema/${cid}`}
              aria-label={`Ver cinema ${theater?.name || ''}`.trim()}
            >
              <span className="max-sm:sr-only">Ver cinema</span>
              <Icon
                name="arrow"
                className="w-3.5 h-3.5 max-sm:w-4 max-sm:h-4"
              />
            </Link>
          )}
        </div>
      </div>
      {/* Below the name row, the address gets the card's full width */}
      <p className="text-[13px] text-muted m-0 break-words">
        {theater?.address || ''}
      </p>
      <RoomBlocks rows={rows} preferences={preferences} />
    </article>
  );
}

/** Renders one `CinemaSessionsBlock` per cinema id. */
function CinemaSessionsList({
  cinemaIds,
  groups,
  scope,
}: {
  cinemaIds: string[];
  groups: Map<string, Showtime[]>;
  scope?: string | null;
}) {
  return (
    <>
      {cinemaIds.map((cinemaId) => (
        <CinemaSessionsBlock
          key={cinemaId}
          cid={cinemaId}
          rows={groups.get(cinemaId)!}
          scope={scope}
        />
      ))}
    </>
  );
}

/** Invitation shown to anonymous users in place of the favorites section. */
function FavoriteDiscovery() {
  const openDialog = useAppStore((s) => s.openDialog);
  return (
    <section className="grid grid-cols-[42px_1fr_auto] items-center gap-4 p-5 max-sm:p-4 border border-lime/24 rounded-app bg-gradient-to-r from-lime-soft to-lime/[1.5%] mb-6 max-sm:grid-cols-[32px_1fr] max-sm:gap-2.5">
      <span
        className="w-[42px] h-[42px] max-sm:w-8 max-sm:h-8 rounded-2xl bg-lime-soft text-lime grid place-items-center"
        aria-hidden
      >
        <Icon name="heart" />
      </span>
      <div className="min-w-0 max-sm:col-start-2">
        <h3 className="text-xl leading-tight -tracking-[0.035em] m-0 mb-1.5">
          Seus cinemas, primeiro.
        </h3>
        <p className="text-[13px] text-muted m-0 max-w-[410px]">
          Favorite os cinemas de que você gosta para vê-los em prioridade na
          programação.
        </p>
      </div>
      <button
        type="button"
        onClick={() => openDialog('auth', { signup: false })}
        className="min-h-11 text-[13px] px-3.5 py-2 rounded-full border border-lime/40 bg-bg/55 whitespace-nowrap hover:bg-lime hover:text-on-lime press max-sm:col-span-2 max-sm:w-fit"
      >
        Entrar ou criar conta <Icon name="arrow" className="w-4 h-4 inline" />
      </button>
    </section>
  );
}

/**
 * Where favorite cinemas are managed: the cinemas page on the Grozze site,
 * the account area (over the same page) inside a studio.
 */
function ManageFavoritesLink({ scope }: { scope?: string | null }) {
  const openDialog = useAppStore((s) => s.openDialog);
  const className = 'text-xs text-[#dce3dc] hover:text-lime';
  if (scope)
    return (
      <button
        type="button"
        className={`${className} min-h-11`}
        onClick={() => openDialog('account-hub', { scope, tab: 'favoritos' })}
      >
        Gerenciar favoritos →
      </button>
    );
  return (
    <Link className={className} href="/cinemas?favoritos=1">
      Gerenciar favoritos →
    </Link>
  );
}

function FavoriteCinemasSection({
  favoriteIds,
  groups,
  hasSavedCinemas,
  scope,
}: {
  favoriteIds: string[];
  groups: Map<string, Showtime[]>;
  hasSavedCinemas: boolean;
  scope?: string | null;
}) {
  const emptyMessage = hasSavedCinemas
    ? 'Nenhum dos seus cinemas favoritos tem sessões para esta seleção.'
    : 'Use o coração na lista abaixo para colocar seus cinemas favoritos aqui.';

  return (
    <section className="mb-6">
      <div className="flex items-center justify-between gap-2.5 mb-2.5">
        <h3 className="text-xl m-0">Cinemas favoritos</h3>
        <ManageFavoritesLink scope={scope} />
      </div>
      {favoriteIds.length ? (
        <CinemaSessionsList
          cinemaIds={favoriteIds}
          groups={groups}
          scope={scope}
        />
      ) : (
        <div className="border border-line rounded-app p-5 bg-surface text-muted">
          <p className="m-0 mb-2">{emptyMessage}</p>
          {!scope && (
            <Link
              className="text-xs text-[#dce3dc] hover:text-lime"
              href="/cinemas?favoritos=1"
            >
              Favoritar cinemas →
            </Link>
          )}
        </div>
      )}
    </section>
  );
}

/**
 * Lists the filtered sessions grouped by cinema: favorite cinemas first
 * (or a sign-in invitation for anonymous users), then the remaining ones.
 */
function ProgramLists({
  rows: allRows,
  filter,
  scope,
  onClearFilters,
}: {
  rows: Showtime[];
  filter: SessionFilterState;
  scope?: string | null;
  onClearFilters: () => void;
}) {
  const logged = useAppStore((s) => s.logged());
  const cinemaSaved = useIsSaved('cinema');
  const profile = useAppStore((s) => s.profile());

  const rows = filterRows(allRows, filter);
  const groups = groupByTheater(rows);
  const cinemaIds = [...groups.keys()];
  const favoriteIds = cinemaIds.filter((id) => cinemaSaved(id));
  const otherIds = cinemaIds.filter((id) => !cinemaSaved(id));

  const otherCinemasEmptyMessage = rows.length
    ? 'Todos os cinemas desta seleção estão nos seus favoritos.'
    : 'Nenhuma sessão neste dia com os filtros escolhidos.';

  return (
    <div>
      {logged ? (
        <FavoriteCinemasSection
          favoriteIds={favoriteIds}
          groups={groups}
          hasSavedCinemas={!!profile?.savedCinemas?.length}
          scope={scope}
        />
      ) : (
        <FavoriteDiscovery />
      )}
      <section>
        <h3 className="text-xl m-0 mb-2.5">
          {logged ? 'Demais cinemas' : 'Cinemas'}
        </h3>
        {otherIds.length ? (
          <CinemaSessionsList
            cinemaIds={otherIds}
            groups={groups}
            scope={scope}
          />
        ) : (
          <div className="border border-line rounded-app p-5 bg-surface text-muted">
            <p className="m-0">{otherCinemasEmptyMessage}</p>
            {!rows.length && (
              <div className="mt-2">
                <TextLink onClick={onClearFilters}>Limpar filtros</TextLink>
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
}

/** From this many cinemas on, the cinema group gets a search field. */
const CINEMA_SEARCH_FROM = 5;

function FilterOptionButton({
  option,
  onClick,
}: {
  option: FilterOption;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={option.disabled}
      aria-pressed={option.active}
      onClick={onClick}
      className={`press flex items-center justify-between gap-2.5 w-full text-left min-h-[41px] bg-[#0c110d] border border-line rounded-[11px] mb-1.5 px-3 py-2.5 text-[13px] text-[#cbd5cd] disabled:opacity-45 disabled:cursor-not-allowed ${
        option.active ? 'bg-lime! text-on-lime! border-lime! font-bold!' : ''
      }`}
    >
      <span className="min-w-0 break-words">{option.label}</span>
      <small className="opacity-75 shrink-0">{option.count}</small>
    </button>
  );
}

function FilterGroup({
  rows: allRows,
  filter,
  onChange,
  filterKey,
  label,
}: {
  rows: Showtime[];
  filter: SessionFilterState;
  onChange: FilterChangeHandler;
  filterKey: 'tech' | 'lang' | 'cinema';
  label: string;
}) {
  const [query, setQuery] = useState('');
  const options = filterGroupOptions(allRows, filter, filterKey);
  if (!options) return null;

  const searchable =
    filterKey === 'cinema' && options.length - 1 >= CINEMA_SEARCH_FROM;
  const term = normalize(query.trim());
  // "Todos" and the picked cinema stay visible whatever is typed
  const shown =
    searchable && term
      ? options.filter(
          (option) =>
            option.value === ALL_OPTION ||
            option.active ||
            normalize(option.label).includes(term)
        )
      : options;
  const pick = (option: FilterOption) =>
    // Clicking the selected option again clears the group
    onChange(
      filterKey,
      filter[filterKey] === option.value ? ALL_OPTION : option.value
    );

  return (
    <div className="mb-5.5" data-filter-group={filterKey}>
      <h4 className="text-[11px] tracking-[0.1em] uppercase text-[#a7b3a9] m-0 mb-2">
        {label}
      </h4>
      {searchable && (
        <label className="relative block mb-2">
          <span className="sr-only">Buscar cinema</span>
          <Icon
            name="search"
            className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-faint pointer-events-none"
          />
          <input
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Buscar cinema"
            autoComplete="off"
            className="w-full min-h-[41px] bg-[#080e0a] border border-line rounded-[11px] pl-9 pr-3 py-2 text-[13px] max-sm:text-base text-white outline-none focus:border-lime/60 transition-colors placeholder:text-faint"
          />
        </label>
      )}
      {/* Long cinema lists scroll inside the group, so the other groups
          and "Limpar filtros" stay in reach */}
      <div
        className={
          searchable
            ? 'max-h-[300px] max-sm:max-h-[260px] overflow-y-auto overscroll-contain pr-1 -mr-1'
            : ''
        }
      >
        {shown.map((option) => (
          <FilterOptionButton
            key={option.value}
            option={option}
            onClick={() => pick(option)}
          />
        ))}
        {shown.length === 1 && term && (
          <p className="text-xs text-muted m-0 px-1 py-2">
            Nenhum cinema encontrado.
          </p>
        )}
      </div>
    </div>
  );
}

function ProgramEyebrow() {
  return (
    <p className="text-[11px] tracking-[0.17em] uppercase font-extrabold text-lime mb-2">
      Programação
    </p>
  );
}

function ReleaseDateBadge({ releaseDate }: { releaseDate: string }) {
  return (
    <div className="inline-flex items-center gap-3 px-3.5 py-2.5 border border-lime/30 bg-lime-soft rounded-[14px]">
      <small className="text-[#c3cfc1] text-[11px] uppercase tracking-[0.12em]">
        Estreia
      </small>
      <strong className="text-lime text-xl">
        {dateLabel(releaseDate, true)}
      </strong>
    </div>
  );
}

/**
 * Where the user is looking, phrased without a preposition so it reads right
 * for any city ("em Rio de Janeiro" would be wrong) and for geolocation.
 */
function nearbyPhrase(location: LocationState): string {
  return location.mode === 'geolocation' ? 'perto de você' : 'na sua cidade';
}

/** Shown while sessions load, when loading fails, or when there are none. */
function EmptyProgram({
  movie,
  showtimes,
  location,
  playsElsewhere,
  picker,
}: {
  movie: Movie;
  showtimes: ShowtimesQuery;
  location: LocationState;
  playsElsewhere: boolean;
  picker: ReactNode;
}) {
  const nearby = nearbyPhrase(location);
  const upcoming =
    validDate(movie.releaseDate) && movie.releaseDate > nowInSaoPaulo().date;

  let hint = '';
  if (playsElsewhere) {
    hint = 'Ele já tem sessões em outras cidades: troque a cidade acima.';
  } else if (upcoming) {
    hint = 'As sessões costumam abrir alguns dias antes da estreia.';
  }

  return (
    <section
      id="sessoes"
      data-focus-group
      tabIndex={-1}
      className="py-8 outline-none"
    >
      <ProgramEyebrow />
      <h2 className="text-[32px] tracking-tight mb-5">Escolha sua sessão</h2>
      {picker}
      {/* Loading, error and "no sessions" each look different: an error
          isn't mistaken for an empty program */}
      <div
        className={`border rounded-app p-6 ${
          showtimes.isError
            ? 'border-danger/40 bg-danger/[0.06]'
            : showtimes.isPending
              ? 'border-line bg-surface'
              : 'border-lime/20 bg-lime-soft'
        }`}
        role={showtimes.isError ? 'alert' : undefined}
      >
        {showtimes.isPending ? (
          <FilmLoader label={`Buscando sessões ${nearby}…`} />
        ) : showtimes.isError ? (
          <>
            <p className="text-lg m-0 mb-1 text-danger">
              Não conseguimos carregar as sessões agora.
            </p>
            <p className="text-muted m-0 mb-3">
              Verifique sua conexão e tente de novo.
            </p>
            <TextLink onClick={() => showtimes.refetch()}>
              Tentar novamente
            </TextLink>
          </>
        ) : (
          <>
            <p className="text-lg m-0 mb-1">
              Ainda não há sessões deste filme {nearby}
              {location.mode !== 'geolocation' && location.city
                ? ` (${location.city})`
                : ''}
              .
            </p>
            {hint && <p className="text-muted m-0 mb-3">{hint}</p>}
            {validDate(movie.releaseDate) && (
              <div className={hint ? '' : 'mt-3'}>
                <ReleaseDateBadge releaseDate={movie.releaseDate} />
              </div>
            )}
          </>
        )}
      </div>
    </section>
  );
}

/**
 * Mobile-only button that shows/hides the filters sidebar. The active
 * filters stay readable on it while the panel is closed.
 */
function MobileFiltersToggle({
  open,
  filter,
  onToggle,
}: {
  open: boolean;
  filter: SessionFilterState;
  onToggle: () => void;
}) {
  const active = [
    filter.tech,
    filter.lang,
    filter.cinema === 'Todos' ? '' : cinema(filter.cinema)?.name || '',
  ].filter((value) => value && value !== 'Todos');
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-expanded={open}
      className="hidden max-sm:flex items-center justify-between px-3.5 py-2.5 border border-line rounded-xl w-full min-h-[42px] mb-3.5 bg-surface text-[13px]"
    >
      <span className="flex items-center gap-2 min-w-0">
        <Icon name="filter" className="w-[18px] h-[18px] shrink-0" />
        <span className="truncate">
          Filtros de sessão
          {active.length > 0 && (
            <span className="text-lime"> · {active.join(' · ')}</span>
          )}
        </span>
      </span>
      <span className="shrink-0 ml-2">{open ? '−' : '+'}</span>
    </button>
  );
}

function FiltersSidebar({
  rows,
  filter,
  mobileOpen,
  onChange,
  onClear,
}: {
  rows: Showtime[];
  filter: SessionFilterState;
  mobileOpen: boolean;
  onChange: FilterChangeHandler;
  onClear: () => void;
}) {
  return (
    <aside
      className={`border-r border-line pr-5 sticky top-[168px] max-h-[calc(100svh-188px)] overflow-y-auto overscroll-contain min-w-0 max-sm:max-h-none max-sm:overflow-visible max-sm:border-0 max-sm:pr-0 max-sm:static max-sm:border max-sm:border-line max-sm:rounded-2xl max-sm:p-4 ${
        mobileOpen ? 'max-sm:block max-sm:animate-panel-in' : 'max-sm:hidden'
      }`}
    >
      <h3 className="text-base mb-4.5 max-sm:hidden">Filtrar sessões</h3>
      {FILTER_GROUPS.map(({ filterKey, label }) => (
        <FilterGroup
          key={filterKey}
          rows={rows}
          filter={filter}
          onChange={onChange}
          filterKey={filterKey}
          label={label}
        />
      ))}
      <TextLink onClick={onClear}>Limpar filtros</TextLink>
    </aside>
  );
}

/**
 * Where the sessions are from. The city is the one picked in the header
 * (no state/city selects here); the button opens the same location dialog.
 */
function ProgramLocation({
  capital = null,
}: {
  /** Set when the user's city has no sessions and the capital's are shown. */
  capital?: LocationState | null;
}) {
  const location = useAppStore((s) => s.location);
  const openDialog = useAppStore((s) => s.openDialog);
  const own =
    location.mode === 'geolocation' && !location.city
      ? 'perto de você'
      : locationLabel(location);
  const place = capital
    ? locationLabel(capital)
    : location.mode === 'geolocation'
      ? 'Perto de você'
      : locationLabel(location);

  return (
    <div className="flex items-center gap-x-3 gap-y-1 flex-wrap mb-5 text-[13px]">
      {capital && (
        <p className="basis-full m-0 mb-1 text-muted">
          Ainda não há sessões deste filme{' '}
          {own.startsWith('perto') ? own : `em ${own}`}. Mostrando as sessões da
          capital do estado.
        </p>
      )}
      {place && (
        <span className="inline-flex items-center gap-1.5 font-semibold text-[#dce3dc]">
          <Icon name="pin" className="w-4 h-4 text-lime" />
          {place}
        </span>
      )}
      <TextLink onClick={() => openDialog('location')}>
        {place ? 'Trocar cidade' : 'Escolher cidade'}
      </TextLink>
    </div>
  );
}

export function MovieProgram({
  m,
  scope,
}: {
  m: Movie;
  scope?: string | null;
}) {
  const location = useAppStore((s) => s.location);
  const showtimes = useMovieShowtimesQuery(m.id);
  const [state, setFilter] = useState<SessionFilterState>(defaultFilmState);
  const [mobileOpen, setMobileOpen] = useState(false);
  // The API is nationwide: keep only open sessions in cinemas near the user.
  // No sessions there → the state capital's; none there either → empty.
  // The capital is only shown here: the city saved in the header stays.
  const { rows, capital } = useMemo(() => {
    const open = openShowtimes(showtimes.data);
    const near = (place: LocationState) =>
      open.filter((showtime) => {
        const theater = cinema(showtime.theater);
        return !!theater && inLocation(theater, place);
      });
    const local = near(location);
    if (local.length || !hasLocation(location)) {
      return { rows: local, capital: null };
    }
    const fallback = capitalLocation(location);
    const inCapital = fallback ? near(fallback) : [];
    return inCapital.length
      ? { rows: inCapital, capital: fallback }
      : { rows: local, capital: null };
  }, [showtimes.data, location]);
  const dates = useMemo(() => movieDates(rows), [rows]);
  // Until a date is picked (or if it's gone after a refetch), use the first
  const filter = dates.includes(state.date)
    ? state
    : { ...state, date: dates[0] || '' };

  const setFilterKey = (key: keyof SessionFilterState, value: string) =>
    setFilter({ ...filter, [key]: value });

  const clearFilters = () =>
    setFilter({
      ...filter,
      tech: ALL_OPTION,
      lang: ALL_OPTION,
      cinema: ALL_OPTION,
    });

  // A new city (picked in the header) has other cinemas: start its filters over
  const locationKey = `${location.mode}|${location.uf}|${location.city}`;
  const [filterLocation, setFilterLocation] = useState(locationKey);
  if (filterLocation !== locationKey) {
    setFilterLocation(locationKey);
    setFilter(defaultFilmState());
  }
  const picker = <ProgramLocation capital={capital} />;

  // Studio pages (gz contract): what the schedule shows, once it has loaded.
  // The picked city having none (even if the capital's are shown) is
  // "no_sessions" for that city; filters leaving nothing is "no_filter_match".
  const shownCount = rows.length ? filterRows(rows, filter).length : 0;
  useGzSessionsView(
    'sessoes',
    showtimes.isPending || !hasLocation(location)
      ? null
      : showtimes.isError
        ? { film_id: m.id, schedule_status: 'error', result_count: 0 }
        : !rows.length || capital
          ? { film_id: m.id, schedule_status: 'no_sessions', result_count: 0 }
          : {
              film_id: m.id,
              session_date: filter.date || undefined,
              schedule_status: shownCount ? 'available' : 'no_filter_match',
              result_count: shownCount,
              filters: [filter.tech, filter.lang, filter.cinema].join('|'),
            }
  );

  // Nothing to book anywhere and no premiere to announce: hide the program
  if (
    showtimes.isSuccess &&
    !openShowtimes(showtimes.data).length &&
    !validDate(m.releaseDate)
  ) {
    return null;
  }

  if (!hasLocation(location)) {
    return (
      <section
        id="sessoes"
        data-focus-group
        tabIndex={-1}
        className="py-8 outline-none"
      >
        <ProgramEyebrow />
        <h2 className="text-[32px] tracking-tight mb-2">Escolha sua sessão</h2>
        <p className="text-muted m-0 mb-4">
          Escolha sua cidade no topo da página para ver as sessões.
        </p>
        {showtimes.isPending ? (
          <FilmLoader label="Buscando sessões…" />
        ) : (
          picker
        )}
      </section>
    );
  }

  if (!rows.length) {
    return (
      <EmptyProgram
        movie={m}
        showtimes={showtimes}
        location={location}
        playsElsewhere={openShowtimes(showtimes.data).length > 0}
        picker={picker}
      />
    );
  }

  return (
    <section
      id="sessoes"
      data-focus-group
      tabIndex={-1}
      className="py-8 outline-none"
      data-program-movie={m.id}
    >
      <ProgramEyebrow />
      <h2 className="text-[32px] max-sm:text-[27px] tracking-tight mb-5">
        Escolha sua sessão
      </h2>
      {picker}
      <MobileFiltersToggle
        open={mobileOpen}
        filter={filter}
        onToggle={() => setMobileOpen((open) => !open)}
      />
      <div className="grid grid-cols-[230px_1fr] max-sm:grid-cols-1 gap-8 max-sm:gap-3.5 items-start">
        <FiltersSidebar
          rows={rows}
          filter={filter}
          mobileOpen={mobileOpen}
          onChange={setFilterKey}
          onClear={clearFilters}
        />
        <div className="min-w-0">
          <Rail aria-label="Datas de sessão" data-filter-group="date">
            {dates.map((date) => (
              <DateButton
                key={date}
                date={date}
                selected={filter.date === date}
                onSelect={() => setFilterKey('date', date)}
              />
            ))}
          </Rail>
          <div className="mt-4">
            <ProgramLists
              // A picked cinema filters these rows (no extra request per cinema)
              rows={rows}
              filter={filter}
              scope={scope}
              onClearFilters={clearFilters}
            />
          </div>
        </div>
      </div>
    </section>
  );
}
