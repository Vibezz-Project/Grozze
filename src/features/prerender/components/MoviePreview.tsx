import {
  hasSessions,
  heroBanner,
  inComingSoon,
  movieArt,
  status,
  statusLabel,
  type Movie,
} from '@/entities/movie';
import { MovieMeta } from '@/features/movies';
import { dateLabel } from '@/shared/lib/date';
import {
  FilmLoader,
  HeroArtBackground,
  HeroBackdrop,
  HeroSideArt,
  Icon,
} from '@/shared/ui';

/**
 * A movie page before its JavaScript runs: the same hero as `MovieHero`
 * (title, picture, details, synopsis), without the buttons that need it.
 * Keep the two alike, so the swap isn't noticed.
 */
export function MoviePreview({
  m,
  scope,
}: {
  m: Movie;
  scope?: string | null;
}) {
  const art = movieArt(m, scope);
  // Off the catalog lists there's no telling where the movie stands
  const listed = hasSessions(m.id) || inComingSoon(m.id);
  const soon = listed && status(m) === 'soon';
  const label = listed ? statusLabel(m) : '';
  return (
    <>
      <section className="hero movie-hero relative isolate bg-hero overflow-hidden">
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
              'linear-gradient(90deg, color-mix(in srgb, var(--color-bg) 94%, transparent), color-mix(in srgb, var(--color-bg) 68%, transparent) 43%, color-mix(in srgb, var(--color-bg) 12%, transparent) 80%), linear-gradient(0deg, var(--color-bg) 1%, transparent 66%)',
          }}
        />
        <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto min-h-[650px] max-sm:min-h-[min(650px,calc(100svh-90px))] flex items-end pt-[174px] pb-[78px] max-sm:pt-[180px] max-sm:pb-6.5 max-sm:justify-center gap-12 max-md:gap-8">
          <div className="w-[720px] max-w-full min-w-0 max-sm:text-center">
            {soon ? (
              <div className="inline-flex items-center gap-3 px-3.5 py-2.5 mb-3.5 border border-lime/30 bg-lime-soft rounded-[14px]">
                <small className="text-[#c3cfc1] text-[11px] uppercase tracking-[0.12em]">
                  Estreia
                </small>
                <strong className="text-lime text-xl">
                  {dateLabel(m.releaseDate, true)}
                </strong>
              </div>
            ) : (
              label && (
                <div className="text-[11px] tracking-[0.17em] uppercase font-extrabold text-lime mb-2">
                  {label}
                </div>
              )
            )}
            <h1 className="text-[62px] max-sm:text-[clamp(29px,8.5vw,39px)] font-extrabold leading-[1.04] -tracking-[0.052em] my-2.5 mb-4.5">
              {m.t}
            </h1>
            <MovieMeta m={m} />
            {/* Where "Salvar" goes */}
            <div aria-hidden className="h-[46px] mb-2.5" />
            <div className="mt-4 max-w-[710px]">
              <p className="text-[#cbd5cd] text-[15px] max-sm:text-[13px] leading-relaxed mb-2.5 line-clamp-3">
                {m.syn || 'A sinopse deste filme ainda não está disponível.'}
              </p>
              {/* Where "Saiba mais" goes */}
              <div aria-hidden className="h-6" />
            </div>
            {/* On phones the page's buttons take two lines */}
            <div className="flex items-start gap-2.5 min-h-[46px] max-sm:min-h-[102px] mt-4.5 max-sm:justify-center">
              {hasSessions(m.id) && (
                // The page reads this anchor when it takes over
                <a
                  className="min-h-[46px] px-5 py-2.5 rounded-button bg-lime text-on-lime font-extrabold inline-flex items-center gap-2 text-sm"
                  href="#sessoes"
                >
                  <Icon name="ticket" /> Sessões
                </a>
              )}
            </div>
          </div>
          {art && <HeroSideArt art={art} alt={`Arte de ${m.t}`} priority />}
        </div>
      </section>
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto py-8 min-h-[65vh]">
        {!soon && <FilmLoader label="Buscando sessões…" />}
      </div>
    </>
  );
}
