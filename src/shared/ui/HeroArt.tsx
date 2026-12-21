'use client';

import { RemoteImage } from './RemoteImage';

/** One resolved cut of an artwork (see `StudioArt` in entities/distributor). */
export interface HeroArtCut {
  src: string;
  /** CSS `object-position`; centered by default. */
  position?: string;
}

/** Artwork of a movie or campaign, with its image files resolved. */
export interface HeroArtSpec {
  /** Campaign color behind everything (any CSS background). */
  background: string;
  desktop: HeroArtCut & { layout: 'side' | 'cover' };
  /** `height`: how far down the hero the phone cut goes (default: all). */
  mobile: HeroArtCut & { height?: string };
  /** The movie's own poster, not a campaign art (measured apart). */
  fromPoster?: boolean;
}

/**
 * Background of a hero with campaign art, in place of `HeroBackdrop`: the
 * campaign color on every screen, the phone cut filling the hero on phones
 * and, with the `cover` layout, the desktop cut filling it on wider
 * screens. With the `side` layout the art is also the hero's photo (in
 * the page column, blurred on the sides, as on the home) and its framed
 * picture is `HeroSideArt`, placed next to the text by the hero itself.
 */
export function HeroArtBackground({
  art,
  priority = false,
}: {
  art: HeroArtSpec;
  priority?: boolean;
}) {
  const { desktop, mobile } = art;
  return (
    <div
      className="absolute inset-0 -z-20 overflow-hidden"
      style={{ background: art.background }}
    >
      {mobile.src && (
        <div
          className="sm:hidden absolute inset-x-0 top-0 [mask-image:linear-gradient(180deg,#000_70%,transparent)]"
          style={{ height: mobile.height || '100%' }}
        >
          <RemoteImage
            src={mobile.src}
            alt=""
            fill
            sizes="100vw"
            draggable={false}
            fetchPriority={priority ? 'high' : 'auto'}
            className="object-cover"
            style={{ objectPosition: mobile.position || 'center' }}
          />
        </div>
      )}
      {desktop.layout === 'side' && desktop.src && (
        // The art as the hero's photo, like the home banner: inside the page
        // column, its edges fading into a blurred, dimmed copy on the sides.
        // Same file and size, so it is downloaded once.
        <div className="max-sm:hidden absolute inset-0 opacity-70">
          <RemoteImage
            src={desktop.src}
            alt=""
            fill
            sizes="(max-width: 1276px) 100vw, 1220px"
            draggable={false}
            aria-hidden
            className="object-cover scale-110 blur-2xl opacity-60"
            style={{ objectPosition: desktop.position || 'center 30%' }}
          />
          <div className="relative h-full mx-auto w-[min(1220px,calc(100%-56px))] [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)]">
            <RemoteImage
              src={desktop.src}
              alt=""
              fill
              sizes="(max-width: 1276px) 100vw, 1220px"
              draggable={false}
              fetchPriority={priority ? 'high' : 'auto'}
              className="object-cover"
              style={{ objectPosition: desktop.position || 'center 30%' }}
            />
          </div>
        </div>
      )}
      {desktop.layout === 'cover' && desktop.src && (
        <div className="max-sm:hidden absolute inset-0">
          <RemoteImage
            src={desktop.src}
            alt=""
            fill
            sizes="100vw"
            draggable={false}
            fetchPriority={priority ? 'high' : 'auto'}
            className="object-cover"
            style={{ objectPosition: desktop.position || 'center' }}
          />
        </div>
      )}
    </div>
  );
}

/**
 * The `side` layout's picture: the art framed next to the hero text, on
 * screens wider than a phone only (phones get the phone cut behind the
 * text instead).
 */
export function HeroSideArt({
  art,
  alt,
  priority = false,
  blend = false,
}: {
  art: HeroArtSpec;
  alt: string;
  priority?: boolean;
  /** Melted into the background (edges fade) instead of a framed picture. */
  blend?: boolean;
}) {
  if (art.desktop.layout !== 'side' || !art.desktop.src) return null;
  return (
    <div
      className={
        blend
          ? 'max-sm:hidden relative shrink-0 w-[min(36vw,440px)] aspect-2/3 [mask-image:radial-gradient(ellipse_62%_58%_at_50%_45%,#000_55%,transparent)]'
          : 'max-sm:hidden relative shrink-0 w-[min(30vw,330px)] aspect-2/3 rounded-app overflow-hidden shadow-[0_30px_80px_rgba(0,0,0,0.55)] ring-1 ring-white/10'
      }
    >
      <RemoteImage
        src={art.desktop.src}
        alt={alt}
        fill
        sizes={blend ? '440px' : '330px'}
        preload={priority}
        fetchPriority={priority ? 'high' : 'auto'}
        draggable={false}
        className="object-cover"
        style={{ objectPosition: art.desktop.position || 'center' }}
      />
    </div>
  );
}
