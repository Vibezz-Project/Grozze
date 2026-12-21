import {
  studioTheme,
  themeVariables,
  wearsPoster,
} from '@/entities/distributor';
import { getMovieForSeo } from '@/entities/movie';
import { posterPalette } from './posterPalette';

/** Keeps a computed value inside its CSS declaration. */
const cssValue = (value: string) => value.replace(/[<>{};]/g, '');

/**
 * A movie page inside a distributor: the colors of the movie's poster over
 * the whole page, so it matches its art. A studio with a theme keeps its
 * fonts, corners, badges and logo; one without keeps the Grozze ones.
 * Rendered on the server after the studio's own style, so it wins from the
 * first paint; leaving the movie brings the studio colors back. Nothing
 * for an unregistered slug, with themes off, or when the poster has no
 * usable color.
 */
export async function FilmThemeStyle({
  slug,
  id,
}: {
  slug: string;
  id: string;
}) {
  if (!wearsPoster(slug)) return null;
  const film = await getMovieForSeo(id);
  const palette = film?.poster ? await posterPalette(film.poster) : null;
  if (!palette) return null;
  const declarations = Object.entries(
    themeVariables({
      heroBackground: '',
      ...studioTheme(slug),
      colors: palette,
    })
  )
    .map(([name, value]) => `${name}:${cssValue(value)}`)
    .join(';');
  return <style>{`:root{${declarations}}`}</style>;
}
