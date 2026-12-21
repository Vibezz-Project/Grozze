'use client';

import { useEffect, useState, type ReactNode } from 'react';
import { dateLabel } from '@/shared/lib/date';
import {
  hasSessions,
  heroBanner,
  status,
  type Movie,
  statusLabel,
} from '@/entities/movie';
import { useAppStore } from '@/shared/store';
import { MovieMeta } from './MovieMeta';
import { Icon, ShareButton, TextLink } from '@/shared/ui';
import { SaveButton } from './SaveButton';
import {
  HeroArtBackground,
  HeroBackdrop,
  HeroSideArt,
  type HeroArtSpec,
} from '@/shared/ui';

/** One label/value pair of the expanded movie details list. */
function HeroDetail({ term, children }: { term: string; children: ReactNode }) {
  return (
    <div>
      <dt className="text-[11px] uppercase tracking-wide text-faint mb-1.5">
        {term}
      </dt>
      <dd className="m-0 text-sm text-[#dae3da]">{children}</dd>
    </div>
  );
}

/**
 * The movie's hero. `art` (a studio's art for this movie) only changes the
 * picture: same title, buttons and links as without it.
 */
export function MovieHero({
  m,
  path,
  art,
}: {
  m: Movie;
  path: string;
  art?: HeroArtSpec | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const setHasHero = useAppStore((s) => s.setHasHero);
  const openDialog = useAppStore((s) => s.openDialog);
  const movieStatus = status(m);
  const upcoming = movieStatus === 'soon';
  const statusEyebrow = statusLabel(m);
  const releaseTerm = movieStatus === 'now' ? 'Estreia nos cinemas' : 'Estreia';

  useEffect(() => {
    setHasHero(true);
    document.body.classList.add('has-hero');
    return () => {
      setHasHero(false);
      document.body.classList.remove('has-hero');
    };
  }, [setHasHero]);

  return (
    <section
      id="movieHero"
      className="hero movie-hero relative isolate bg-hero overflow-hidden"
      data-movie={m.id}
      // Studio pages measure the hero as a creative (gz contract): the
      // campaign art and the catalog's default art are different pieces
      data-gz-placement="film_hero"
      data-gz-creative={`${m.id}_${art && !art.fromPoster ? 'campaign_art' : 'default_art'}`}
      data-gz-film={m.id}
    >
      {art ? (
        <HeroArtBackground art={art} priority />
      ) : (
        <HeroBackdrop
          src={heroBanner(m)}
          fallbackColor={m.colors?.[0]}
          priority
        />
      )}
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            // The page's own background (a studio's or the poster's colors)
            'linear-gradient(90deg, color-mix(in srgb, var(--color-bg) 94%, transparent), color-mix(in srgb, var(--color-bg) 68%, transparent) 43%, color-mix(in srgb, var(--color-bg) 12%, transparent) 80%), linear-gradient(0deg, var(--color-bg) 1%, transparent 66%)',
        }}
      />
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto min-h-[650px] max-sm:min-h-[min(650px,calc(100svh-90px))] flex items-end pt-[174px] pb-[78px] max-sm:pt-[180px] max-sm:pb-6.5 max-sm:justify-center gap-12 max-md:gap-8">
        <div className="w-[720px] max-w-full min-w-0 max-sm:text-center">
          {upcoming ? (
            <div className="inline-flex items-center gap-3 px-3.5 py-2.5 mb-3.5 border border-lime/30 bg-lime-soft rounded-[14px]">
              <small className="text-[#c3cfc1] text-[11px] uppercase tracking-[0.12em]">
                Estreia
              </small>
              <strong className="text-lime text-xl">
                {dateLabel(m.releaseDate, true)}
              </strong>
            </div>
          ) : (
            statusEyebrow && (
              <div className="text-[11px] tracking-[0.17em] uppercase font-extrabold text-lime mb-2">
                {statusEyebrow}
              </div>
            )
          )}
          <h1 className="text-[62px] max-sm:text-[clamp(29px,8.5vw,39px)] font-extrabold leading-[1.04] -tracking-[0.052em] my-2.5 mb-4.5">
            {m.t}
          </h1>
          <MovieMeta m={m} />
          <div className="flex justify-start max-sm:justify-center mb-2.5">
            <SaveButton m={m} path={path} />
          </div>
          <div className="mt-4 max-w-[710px]">
            <p
              className={`text-[#cbd5cd] text-[15px] max-sm:text-[13px] leading-relaxed mb-2.5 ${expanded ? '' : 'line-clamp-3'}`}
            >
              {m.syn || 'A sinopse deste filme ainda não está disponível.'}
            </p>
            <TextLink
              onClick={() => setExpanded((v) => !v)}
              aria-expanded={expanded}
            >
              {expanded ? 'Ver menos' : 'Saiba mais'}
            </TextLink>
            {expanded && (
              <dl className="animate-panel-in grid grid-cols-2 max-sm:grid-cols-1 gap-5.5 max-sm:gap-2.5 mt-4.5 max-sm:text-center">
                {m.director && (
                  <HeroDetail term="Direção">{m.director}</HeroDetail>
                )}
                {!!m.cast?.length && (
                  <HeroDetail term="Elenco principal">
                    {m.cast.join(', ')}
                  </HeroDetail>
                )}
                <HeroDetail term="Distribuição">{m.distLabel}</HeroDetail>
                <HeroDetail term={releaseTerm}>
                  {dateLabel(m.releaseDate, true)}
                </HeroDetail>
              </dl>
            )}
          </div>
          <div className="flex items-center gap-2.5 flex-wrap mt-4.5 max-sm:justify-center">
            {hasSessions(m.id) && (
              <a
                className="min-h-[46px] px-5 py-2.5 rounded-button bg-lime text-on-lime font-extrabold inline-flex items-center gap-2 text-sm hover:bg-lime-hover press"
                href="#sessoes"
                data-gz-cta
              >
                <Icon name="ticket" /> Sessões
              </a>
            )}
            <button
              type="button"
              className="min-h-[46px] px-5 py-2.5 rounded-button border border-line bg-white/[0.035] inline-flex items-center gap-2 text-sm font-semibold hover:bg-lime-soft hover:border-lime/40 press"
              onClick={() => openDialog('trailer', { movieId: m.id })}
              data-gz-cta
            >
              <Icon name="play" /> Trailer
            </button>
            <ShareButton
              title={m.t}
              text={`${m.t}: sessões e horários na Grozze`}
              contentType="movie"
              itemId={m.id}
              params={{ movie_title: m.t, movie_genre: m.genre }}
            />
          </div>
        </div>
        {art && <HeroSideArt art={art} alt={`Arte de ${m.t}`} priority />}
      </div>
    </section>
  );
}
