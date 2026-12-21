import { STUDIO_THEMES_ENABLED } from '@/shared/lib/features';
import { DISTRIBUTORS } from './model';

/**
 * Whether a movie page inside this distributor wears the movie's poster
 * (its colors and the poster as the hero photo): every registered
 * distributor, themed or not, while studio themes are on.
 */
export function wearsPoster(slug: string | null | undefined): boolean {
  return (
    STUDIO_THEMES_ENABLED &&
    !!slug &&
    DISTRIBUTORS.some((distributor) => distributor.slug === slug)
  );
}
