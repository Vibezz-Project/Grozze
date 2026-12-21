import { studioTheme, themeVariables } from '@/entities/distributor';
import { getMovieForSeo } from '@/entities/movie';
import { posterPalette } from './posterPalette';

/** Keeps a computed value inside its CSS declaration. */
const cssValue = (value: string) => value.replace(/[<>{};]/g, '');

/**
 * A movie page inside a studio: the studio's theme (fonts, corners, badges,
 * logo) with the colors of the movie's poster, so the whole page matches
 * its art. Rendered on the server after the studio's own style, so it wins
 * from the first paint; leaving the movie brings the studio colors back.
 * Nothing when the studio has no theme (or themes are off) or the poster
 * has no usable color.
 */
export async function FilmThemeStyle({
  slug,
  id,
}: {
  slug: string;
  id: string;
}) {
  const theme = studioTheme(slug);
  if (!theme) return null;
  const film = await getMovieForSeo(id);
  const palette = film?.poster ? await posterPalette(film.poster) : null;
  if (!palette) return null;
  const declarations = Object.entries(
    themeVariables({ ...theme, colors: palette })
  )
    .map(([name, value]) => `${name}:${cssValue(value)}`)
    .join(';');
  return <style>{`:root{${declarations}}`}</style>;
}
