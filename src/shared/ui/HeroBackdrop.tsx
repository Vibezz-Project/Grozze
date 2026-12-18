'use client';

import { RemoteImage } from './RemoteImage';

/**
 * Background image of a hero (home carousel, movie page): the banner takes
 * the width of the page container (the same column as the text), centered,
 * with `object-cover` centered. Cover keeps the image's own proportions: it
 * never stretches or squashes it, it only crops the edges that don't fit.
 * Outside the container, a blurred, darker copy of the same banner fills the
 * sides, and the banner's own edges fade into it: no hard cut on either side.
 * Both use the same file (same `sizes`), so it is downloaded once.
 *
 * Without a banner the hero shows only its tinted gradient (no poster).
 * The file is used as the API sends it: if a banner looks distorted or
 * low-resolution here, it already comes like that from the catalog/CMS.
 */
export function HeroBackdrop({
  src,
  fallbackColor,
  priority = false,
  animate = false,
}: {
  /** The movie's banner; leave empty when it only has a poster. */
  src?: string;
  /** Tint shown while there is no image (or it fails). */
  fallbackColor?: string;
  /** First hero image on the page: load it before anything else. */
  priority?: boolean;
  /** Fade in (carousel slides). */
  animate?: boolean;
}) {
  return (
    <div
      className="absolute inset-0 -z-20 overflow-hidden opacity-85"
      style={{
        background: `radial-gradient(circle at 75% 20%, ${fallbackColor || '#294630'}, #06110a)`,
      }}
    >
      {src && (
        <>
          {/* The sides: the same banner, blurred and dimmed, edge to edge */}
          <RemoteImage
            src={src}
            alt=""
            fill
            sizes="(max-width: 1276px) 100vw, 1220px"
            draggable={false}
            aria-hidden
            className={`object-cover object-center scale-110 blur-2xl opacity-60 ${animate ? 'animate-fade-in' : ''}`}
          />
          {/* The banner itself, its left and right edges fading into the blur */}
          <div className="relative h-full mx-auto w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] [mask-image:linear-gradient(90deg,transparent,#000_10%,#000_90%,transparent)] max-sm:[mask-image:linear-gradient(90deg,transparent,#000_6%,#000_94%,transparent)]">
            <RemoteImage
              src={src}
              alt=""
              fill
              sizes="(max-width: 1276px) 100vw, 1220px"
              preload={priority}
              fetchPriority={priority ? 'high' : 'auto'}
              draggable={false}
              className={`object-cover object-center ${animate ? 'animate-fade-in' : ''}`}
            />
          </div>
        </>
      )}
    </div>
  );
}
