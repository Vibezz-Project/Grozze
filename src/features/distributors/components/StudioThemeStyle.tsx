import { studioTheme, themeVariables } from '@/entities/distributor';

/** Keeps a configured value inside its CSS declaration. */
const cssValue = (value: string) => value.replace(/[<>{};]/g, '');

/**
 * The studio's theme as CSS variables over the site's tokens (globals.css),
 * rendered with the page so the first paint already has the studio's
 * colors. Header, footer and dialogs read the same tokens, so they follow.
 * Leaving the studio unmounts it and the Grozze look returns. Nothing when
 * the studio has no theme (or themes are off).
 */
export function StudioThemeStyle({ slug }: { slug: string }) {
  const theme = studioTheme(slug);
  if (!theme) return null;
  const declarations = Object.entries(themeVariables(theme))
    .map(([name, value]) => `${name}:${cssValue(value)}`)
    .join(';');
  return <style>{`:root{${declarations}}`}</style>;
}
