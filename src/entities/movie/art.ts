import { studioArt, wearsPoster, type ArtCrop } from '@/entities/distributor';
import { safeImage } from '@/shared/lib/media';
import type { HeroArtSpec } from '@/shared/ui';
import { heroBanner } from './model';
import type { Movie } from './types';

/** File of one art cut: the movie's own poster/banner, or a given URL. */
function cutSource(m: Movie, crop: ArtCrop): string {
  if (crop.image === 'poster') return m.poster || '';
  if (crop.image === 'backdrop') return heroBanner(m) || m.poster || '';
  return safeImage(crop.image);
}

/**
 * The movie's art inside a studio, with its files resolved. Without art of
 * its own, a movie page inside any registered distributor uses its poster
 * (framed beside the title and as the hero photo, cropped on phones), over
 * the page's own hero color. Null elsewhere (or without any usable file),
 * so the hero keeps the movie's standard banner.
 */
export function movieArt(
  m: Movie,
  scope: string | null | undefined
): HeroArtSpec | null {
  const art = studioArt(scope, m.id);
  if (!art) {
    if (!wearsPoster(scope) || !m.poster) return null;
    return {
      fromPoster: true,
      background: 'var(--color-hero)',
      desktop: { src: m.poster, layout: 'side' },
      mobile: { src: m.poster, position: 'center 30%', height: '55%' },
    };
  }
  const desktop = cutSource(m, art.desktop);
  const mobile = cutSource(m, art.mobile);
  if (!desktop && !mobile) return null;
  return {
    background: art.background,
    desktop: {
      src: desktop,
      position: art.desktop.position,
      layout: art.desktop.layout,
    },
    mobile: {
      src: mobile,
      position: art.mobile.position,
      height: art.mobile.height,
    },
  };
}
