/** Folder the site is served from; empty except in the test copy. */
const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '';

/** A partner campaign piece, as `StudioPromo` in entities/distributor. */
export interface PromoBannerItem {
  id: string;
  sponsor: string;
  alt: string;
  desktop: { src: string; width: number; height: number };
  mobile: { src: string; width: number; height: number };
  href?: string;
}

/**
 * Partner campaign banner in the page column: the horizontal cut from
 * tablets up, the vertical one on phones, under a "Publicidade" label.
 * `compact` (above a movie's sessions): narrower, and the horizontal cut
 * on phones too, so the sessions stay close.
 * Measured as a gz creative (`placement` + the piece's id); a click on
 * the link counts as a creative click.
 */
export function PromoBanner({
  promo,
  placement,
  filmId,
  compact = false,
}: {
  promo: PromoBannerItem;
  placement: string;
  filmId?: string;
  compact?: boolean;
}) {
  const picture = (
    <picture>
      {!compact && (
        <source
          media="(max-width: 639px)"
          srcSet={BASE_PATH + promo.mobile.src}
          width={promo.mobile.width}
          height={promo.mobile.height}
        />
      )}
      <img
        src={BASE_PATH + promo.desktop.src}
        width={promo.desktop.width}
        height={promo.desktop.height}
        alt={promo.alt}
        loading="lazy"
        decoding="async"
        className="block w-full h-auto"
      />
    </picture>
  );
  return (
    <aside
      aria-label={`Publicidade: ${promo.sponsor}`}
      className={`w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto ${compact ? 'pt-8 max-sm:pt-6' : 'py-8 max-sm:py-6'}`}
    >
      <div className={compact ? 'max-w-[860px] mx-auto' : undefined}>
        <div className="text-[11px] uppercase tracking-[0.14em] text-faint mb-2">
          Publicidade · {promo.sponsor}
        </div>
        <div
          className={`rounded-app overflow-hidden ring-1 ring-white/10 ${compact ? '' : 'max-sm:max-w-[420px] max-sm:mx-auto'}`}
          data-gz-placement={placement}
          data-gz-creative={promo.id}
          data-gz-film={filmId}
        >
          {promo.href ? (
            <a
              href={promo.href}
              target="_blank"
              rel="sponsored noopener noreferrer"
              className="block press"
              data-gz-cta
            >
              {picture}
            </a>
          ) : (
            picture
          )}
        </div>
      </div>
    </aside>
  );
}
