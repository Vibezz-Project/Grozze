'use client';

import Link from 'next/link';
import { useEffect, useState, type CSSProperties } from 'react';
import {
  allMovies,
  heroBanner,
  movieHref,
  status,
  statusLabel,
  StatusTag,
  type Movie,
} from '@/entities/movie';
import {
  DISTRIBUTORS,
  studioConfig,
  studioPromos,
  studioTheme,
} from '@/entities/distributor';
import { STUDIO_THEMES_ENABLED } from '@/shared/lib/features';
import { useAppStore } from '@/shared/store';
import { MovieMeta, MovieSection } from '@/features/movies';
import { NewsSection, useNewsListQuery } from '@/features/news';
import {
  Icon,
  NotFound,
  PromoBanner,
  RemoteImage,
  TextLink,
} from '@/shared/ui';

/** Earliest first: next session for pre-sales, release date otherwise. */
function bySoonest(a: Movie, b: Movie) {
  const dateOf = (m: Movie) =>
    (status(m) === 'presale' && m.firstShowtime) || m.releaseDate || '9999';
  return dateOf(a).localeCompare(dateOf(b));
}

/**
 * The studio's movies split for the page: in theaters today, and coming
 * (pre-sales first, each with its badge, then announced releases). A movie
 * is in exactly one of them.
 */
function studioSections(movies: Movie[]) {
  const inTheaters = movies.filter((m) => status(m) === 'now');
  const presale = movies.filter((m) => status(m) === 'presale');
  const soon = movies.filter((m) => status(m) === 'soon');
  return {
    inTheaters,
    coming: [...presale.sort(bySoonest), ...soon.sort(bySoonest)],
    hasPresale: presale.length > 0,
  };
}

/** The configured featured movie, else the first in theaters, else any. */
function featuredOf(movies: Movie[], featuredId?: string) {
  return (
    movies.find((m) => m.id === featuredId) ||
    movies.find((m) => status(m) === 'now') ||
    movies[0]
  );
}

/** A neighbour of the featured movie in the hero's bottom strip. */
function HeroNeighbour({
  film,
  side,
  onSelect,
}: {
  film: Movie;
  side: 'prev' | 'next';
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-label={`Destacar ${film.t}`}
      data-item-id={film.id}
      data-item-name={film.t}
      data-item-type="movie"
      className={`group flex items-center gap-3.5 min-w-0 text-left press ${side === 'next' ? 'flex-row-reverse text-right' : ''}`}
    >
      <span className="relative w-16 h-16 shrink-0 rounded-full overflow-hidden ring-2 ring-white/15 group-hover:ring-lime transition-colors">
        {film.poster && (
          <RemoteImage
            src={film.poster}
            alt=""
            fill
            sizes="64px"
            quality={60}
            className="object-cover"
          />
        )}
      </span>
      <span className="min-w-0">
        <strong className="font-display block text-lg leading-tight truncate">
          {film.t}
        </strong>
        <StatusTag m={film} className="text-xs text-muted" />
      </span>
    </button>
  );
}

/**
 * The studio's featured movie, as a cinematic hero: the movie's photo (its
 * catalog banner) fills the background, the title large on the left with a
 * vertical status label, and a bottom strip to move between featured
 * movies. Same links and buttons whatever the studio's theme.
 */
function FeaturedHero({
  films,
  index,
  onSelect,
  slug,
}: {
  films: Movie[];
  index: number;
  onSelect: (index: number) => void;
  slug: string;
}) {
  const [expanded, setExpanded] = useState(false);
  const openDialog = useAppStore((s) => s.openDialog);
  const setHasHero = useAppStore((s) => s.setHasHero);
  const film = films[index];

  // Transparent header over the hero until the page scrolls (as on the
  // movie page)
  useEffect(() => {
    setHasHero(true);
    document.body.classList.add('has-hero');
    return () => {
      setHasHero(false);
      document.body.classList.remove('has-hero');
    };
  }, [setHasHero]);
  const theme = studioTheme(slug);
  const banner = heroBanner(film);
  // The studio's crops of the movie's own banner (phone and desktop)
  const crop = STUDIO_THEMES_ENABLED ? studioConfig(slug).heroCrop : undefined;
  const cropStyle = {
    '--hero-pos-mobile': crop?.mobile || 'center',
    '--hero-pos-desktop': crop?.desktop || 'center',
  } as CSSProperties;
  const count = films.length;
  const prevIndex = (index - 1 + count) % count;
  const nextIndex = (index + 1) % count;
  const go = (target: number) => {
    setExpanded(false);
    onSelect(target);
  };

  return (
    <section
      className="hero relative isolate bg-hero overflow-hidden"
      style={
        !banner && theme ? { background: theme.heroBackground } : undefined
      }
      aria-roledescription="carrossel"
      aria-label="Destaques"
    >
      {banner && (
        <div className="absolute inset-0 -z-20" style={cropStyle}>
          <RemoteImage
            key={banner}
            src={banner}
            alt=""
            fill
            sizes="100vw"
            preload
            className="object-cover object-[var(--hero-pos-mobile)] sm:object-[var(--hero-pos-desktop)] animate-fade-in"
          />
        </div>
      )}
      {/* Keeps the text readable over any picture */}
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            'linear-gradient(90deg, color-mix(in srgb, var(--color-bg) 90%, transparent), color-mix(in srgb, var(--color-bg) 45%, transparent) 42%, transparent 75%), linear-gradient(0deg, var(--color-bg) 2%, transparent 45%)',
        }}
      />
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto">
        <div className="relative min-h-[600px] max-sm:min-h-[560px] pt-[150px] max-sm:pt-[220px] flex items-center justify-between gap-10 max-md:gap-6 pb-8">
          {/* Vertical status label along the left edge (desktop) */}
          <div
            className="max-md:hidden absolute -left-1 top-1/2 -translate-y-1/2 rotate-180 [writing-mode:vertical-rl] flex items-center gap-2.5 text-[11px] tracking-[0.2em] uppercase font-bold text-muted"
            aria-hidden
          >
            <Icon name="clock" className="w-4 h-4 rotate-90" />
            {statusLabel(film)}
            {film.release ? ` · ${film.release}` : ''}
          </div>
          {/* One creative per slide (gz contract): remounted with each
              film, so a new slide counts its own impression */}
          <div
            key={film.id}
            className="w-[640px] max-w-full min-w-0 md:pl-12 animate-fade-in"
            data-gz-placement="studio_hero"
            data-gz-creative={`${film.id}_${banner ? 'banner' : 'theme_background'}`}
            data-gz-film={film.id}
          >
            <StatusTag
              m={film}
              className="md:hidden text-[11px] tracking-[0.17em] uppercase font-extrabold text-lime mb-2"
            />
            <h2 className="text-[64px] max-md:text-[48px] max-sm:text-[36px] font-extrabold leading-[1.02] -tracking-[0.04em] mb-4">
              {film.t}
            </h2>
            <MovieMeta m={film} />
            {film.syn && (
              <div className="mb-5 max-w-[520px]">
                <p
                  id="featured-synopsis"
                  className={`text-[#cbd5cd] text-base max-sm:text-sm leading-relaxed mb-1.5 ${expanded ? '' : 'line-clamp-2'}`}
                >
                  {film.syn}
                </p>
                <TextLink
                  onClick={() => setExpanded((open) => !open)}
                  aria-expanded={expanded}
                  aria-controls="featured-synopsis"
                >
                  {expanded ? 'Ver menos' : 'Saiba mais'}
                </TextLink>
              </div>
            )}
            <div className="flex items-center gap-5 flex-wrap">
              <Link
                className="min-h-[46px] px-5 py-2.5 rounded-button bg-lime text-on-lime font-extrabold inline-flex items-center gap-2 text-sm hover:bg-lime-hover press"
                href={movieHref(film.id, slug)}
                data-gz-cta
              >
                Ver filme <Icon name="arrow" className="w-4 h-4" />
              </Link>
              {film.trailer && (
                <button
                  type="button"
                  className="group inline-flex items-center gap-3 text-sm font-bold text-lime underline underline-offset-4 decoration-2 press"
                  onClick={() => openDialog('trailer', { movieId: film.id })}
                  data-gz-cta
                >
                  Ver trailer
                  <span className="w-11 h-11 rounded-full border-2 border-lime grid place-items-center group-hover:bg-lime group-hover:text-on-lime transition-colors">
                    <Icon name="play" className="w-4 h-4" />
                  </span>
                </button>
              )}
            </div>
          </div>
        </div>
        {count > 1 && (
          <div className="grid grid-cols-[1fr_auto_1fr] max-sm:grid-cols-1 items-center gap-6 border-t border-white/10 py-6 max-sm:py-4">
            <div className="max-sm:hidden min-w-0 border-r border-white/10 pr-6">
              <HeroNeighbour
                film={films[prevIndex]}
                side="prev"
                onSelect={() => go(prevIndex)}
              />
            </div>
            <div className="flex items-center justify-center gap-6">
              <button
                type="button"
                onClick={() => go(prevIndex)}
                aria-label="Destaque anterior"
                className="flex items-center gap-3 text-[10px] tracking-[0.2em] uppercase font-bold text-muted hover:text-app-text press"
              >
                <span className="w-11 h-11 rounded-full bg-app-text text-bg grid place-items-center">
                  <Icon name="arrow" className="w-4 h-4 rotate-180" />
                </span>
                Anterior
              </button>
              <span
                className="text-xs text-faint tabular-nums"
                aria-live="polite"
              >
                {index + 1} / {count}
              </span>
              <button
                type="button"
                onClick={() => go(nextIndex)}
                aria-label="Próximo destaque"
                className="flex items-center gap-3 text-[10px] tracking-[0.2em] uppercase font-bold text-muted hover:text-app-text press"
              >
                Próximo
                <span className="w-11 h-11 rounded-full bg-app-text text-bg grid place-items-center">
                  <Icon name="arrow" className="w-4 h-4" />
                </span>
              </button>
            </div>
            <div className="max-sm:hidden min-w-0 border-l border-white/10 pl-6 flex justify-end">
              <HeroNeighbour
                film={films[nextIndex]}
                side="next"
                onSelect={() => go(nextIndex)}
              />
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

/** Featured first, then the others in theaters and on pre-sale (up to 8). */
function featuredList(featured: Movie | undefined, movies: Movie[]) {
  if (!featured) return [];
  const others = movies.filter(
    (m) => m.id !== featured.id && status(m) !== 'soon'
  );
  return [featured, ...others].slice(0, 8);
}

export function DistributorPage({ slug }: { slug: string }) {
  const content = useAppStore((s) => s.content);
  const [heroIndex, setHeroIndex] = useState(0);
  // News is no longer distributor-scoped (the API doesn't model that): show the latest
  const latestNews = useNewsListQuery(1, 3).data?.items ?? [];
  const distributor = DISTRIBUTORS.find(
    (candidate) =>
      candidate.slug === slug &&
      candidate.status === 'active' &&
      candidate.public
  );
  if (!distributor) return <NotFound />;
  // With sessions (`/movies`) or announced and claimed by the studio
  // (`STUDIOS[slug].upcoming`, assigned when the catalog loads)
  const distributorMovies = allMovies(content).filter(
    (distributorMovie) => distributorMovie.dist === slug
  );
  const { inTheaters, coming, hasPresale } = studioSections(distributorMovies);
  const featuredMovie = featuredOf(
    distributorMovies,
    studioConfig(slug).featured
  );
  const heroFilms = featuredList(featuredMovie, distributorMovies);

  return (
    <div>
      {/* The header already shows the studio; the heading stays for screen readers */}
      <h1 className="sr-only">{distributor.name}</h1>
      {heroFilms.length > 0 && (
        <FeaturedHero
          films={heroFilms}
          index={Math.min(heroIndex, heroFilms.length - 1)}
          onSelect={setHeroIndex}
          slug={slug}
        />
      )}
      <MovieSection title="Nos cinemas" list={inTheaters} scope={slug} />
      {studioPromos(slug).map((promo) => (
        <PromoBanner key={promo.id} promo={promo} placement="studio_promo" />
      ))}
      <MovieSection
        title="Vem aí"
        eyebrow={hasPresale ? 'Pré-venda e próximos lançamentos' : undefined}
        list={coming}
        scope={slug}
      />
      <NewsSection items={latestNews} title="Notícias" scope={slug} />
    </div>
  );
}
