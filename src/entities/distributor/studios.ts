import { STUDIO_THEMES_ENABLED } from '@/shared/lib/features';
import { DISTRIBUTORS } from './model';

/**
 * Studio pages (`/distribuidora/{slug}`): what each studio adds on top of the
 * standard Grozze page. Everything here is optional; a studio without an
 * entry keeps the Grozze look and only the movies the catalog assigns to it.
 * The visual parts (theme and art) never change titles, buttons or links.
 */

/** One cut of an artwork: which image and which part of it shows. */
export interface ArtCrop {
  /** `poster`/`backdrop` use the movie's catalog image; or an HTTPS URL. */
  image: 'poster' | 'backdrop' | (string & {});
  /** CSS `object-position` of the cut ("center 30%"). Default: centered. */
  position?: string;
}

/** Art of a movie or campaign, for the hero spaces that already exist. */
export interface StudioArt {
  /** Campaign color behind the art (any CSS background). */
  background: string;
  /**
   * Desktop: `side` puts the art next to the text (a framed poster);
   * `cover` fills the hero behind the text.
   */
  desktop: ArtCrop & { layout: 'side' | 'cover' };
  /**
   * Phone: behind the text, from the top of the hero down to `height`
   * (CSS length or %, default the whole hero), fading into the page.
   */
  mobile: ArtCrop & { height?: string };
}

/** Look of a studio's pages: header, buttons, badges and fonts. */
export interface StudioTheme {
  /**
   * Authorized logo for the header. Without it, the studio's name is
   * written in text (never an unofficial logo).
   */
  logo?: { src: string; width: number; height: number; showName?: boolean };
  colors: {
    /** Buttons, links, badges, highlights (Grozze: lime). */
    accent: string;
    accentHover: string;
    /** Text on an `accent` fill; it must contrast with it. */
    onAccent: string;
    /** Faint accent fills (selected chips, favorites). */
    accentSoft: string;
    /** Page background and the two card levels above it. */
    bg: string;
    surface: string;
    surface2: string;
    /** Base of the hero banners. */
    hero: string;
  };
  /** CSS font stack for titles (only fonts the site already loads or the system has). */
  displayFont?: string;
  /** Corner radius of buttons and badges (CSS length). Default: round. */
  buttonRadius?: string;
  badgeRadius?: string;
  /** `solid` badges are filled with the accent; `outline` (default) are not. */
  badgeStyle?: 'outline' | 'solid';
  /** Studio page hero when the featured movie has no art of its own. */
  heroBackground: string;
}

export interface StudioConfig {
  /** Official / published brand mark used in the studio header. */
  logo?: { src: string; width: number; height: number; showName?: boolean };
  theme?: StudioTheme;
  /**
   * Movie featured in the studio page hero. Default: the first movie in
   * theaters.
   */
  featured?: string;
  /**
   * The studio's announced releases. `/movies/coming-soon` has no
   * distributor field, so they are listed here by catalog id.
   */
  upcoming?: string[];
  /**
   * Movies whose sessions before the release date are confirmed previews
   * ("pré-estreia"). The catalog's `pre_release_date` also confirms one;
   * without either, early sessions are labeled pre-sale only.
   */
  previews?: string[];
  /** Art per movie id (movie page and, when featured, the studio hero). */
  art?: Record<string, StudioArt>;
  /** Crops of the featured movie's banner when it has no art of its own. */
  heroCrop?: { desktop?: string; mobile?: string };
  /** Partner campaigns shown on the studio page and on movie pages. */
  promos?: StudioPromo[];
}

/** One cut of a partner campaign piece (file in `public/`). */
export interface PromoCut {
  src: string;
  width: number;
  height: number;
}

/**
 * A partner campaign piece (e.g. a co-branded delivery ad), labeled as
 * advertising. `id` is its gz `creative_id`.
 */
export interface StudioPromo {
  id: string;
  /** Advertiser, shown in the "Publicidade" label. */
  sponsor: string;
  /** What the piece says, for screen readers. */
  alt: string;
  desktop: PromoCut;
  /** Vertical cut for phones. */
  mobile: PromoCut;
  /** Advertiser's page; without it the piece is not a link. */
  href?: string;
  /** Shown on the studio page. */
  studioPage?: boolean;
  /** Movie pages (catalog ids) that show it. */
  films?: string[];
}

/** Night-sky blues of the Disney identity, no lime anywhere. */
const DISNEY_THEME: StudioTheme = {
  logo: {
    src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Disney_wordmark.svg',
    width: 700,
    height: 294,
  },
  colors: {
    accent: '#7cc8ff',
    accentHover: '#a8dcff',
    onAccent: '#041030',
    accentSoft: 'rgba(124, 200, 255, 0.1)',
    bg: '#040a1c',
    surface: '#0a1230',
    surface2: '#101a3e',
    hero: '#071334',
  },
  displayFont:
    "ui-rounded, 'SF Pro Rounded', 'Segoe UI Variable Display', 'Avenir Next', 'Inter Variable', sans-serif",
  buttonRadius: '12px',
  badgeRadius: '8px',
  badgeStyle: 'solid',
  heroBackground:
    'radial-gradient(ellipse at 78% 18%, rgba(124, 200, 255, 0.32), transparent 46%), radial-gradient(ellipse at 15% 100%, rgba(73, 61, 180, 0.4), transparent 55%), linear-gradient(160deg, #0b1b4d, #040a1c 70%)',
};

export const STUDIOS: Record<string, StudioConfig> = {
  disney: {
    theme: DISNEY_THEME,
    featured: '22941',
    // Disney releases in `/movies/coming-soon` (checked on 2026-12-21)
    upcoming: ['22928', '22766', '23893', '21588'],
    previews: [],
    promos: [
      {
        // Keeta × Vingadores: Doutor Destino ("Delivery que salva o dia")
        id: 'keeta_delivery_vingadores',
        sponsor: 'Keeta',
        alt: 'Keeta e Vingadores: Doutor Destino. Delivery que salva o dia: chega em 28 minutos, em média.',
        desktop: {
          src: '/campanhas/keeta/delivery-horizontal.webp',
          width: 1200,
          height: 599,
        },
        mobile: {
          src: '/campanhas/keeta/delivery-vertical.webp',
          width: 335,
          height: 597,
        },
        studioPage: true,
        films: ['22941'],
      },
    ],
    art: {
      // Vingadores: Doutor Destino — campaign poster (gold tapestry, green cape)
      '22941': {
        background:
          'radial-gradient(ellipse at 74% 30%, rgba(176, 128, 46, 0.55), transparent 48%), radial-gradient(ellipse at 20% 90%, rgba(34, 92, 58, 0.55), transparent 55%), linear-gradient(120deg, #06100b, #10261a 55%, #241b0b)',
        desktop: { image: 'poster', layout: 'side' },
        // The hooded figure under the globe, above the title; the poster's
        // own lettering stays out of view
        mobile: { image: 'poster', position: 'center 55%', height: '46%' },
      },
    },
  },
  warner: {
    logo: {
      src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Warner_Bros._Pictures_2023_(Horizontal_Print).svg',
      width: 512,
      height: 123,
    },
  },
  universal: {
    logo: {
      src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Universal_Pictures_2021_(Blue).svg',
      width: 1000,
      height: 614,
    },
  },
  sony: {
    logo: {
      src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Sony_Pictures_logo.svg',
      width: 100,
      height: 155,
      showName: true,
    },
  },
  paramount: {
    logo: {
      src: 'https://commons.wikimedia.org/wiki/Special:FilePath/Paramount_Pictures_Wordmark.svg',
      width: 1000,
      height: 143,
    },
  },
  paris: {
    logo: {
      src: 'https://www.parisfilmes.com.br/wp-content/themes/on-paris-filmes/images/logo-paris-desktop.png',
      width: 512,
      height: 128,
    },
  },
};

/** Partner pieces of a studio page, or of one of its movie pages. */
export function studioPromos(
  slug: string | null | undefined,
  movieId?: string
): StudioPromo[] {
  if (!STUDIO_THEMES_ENABLED) return [];
  return (studioConfig(slug).promos ?? []).filter((promo) =>
    movieId ? promo.films?.includes(movieId) : promo.studioPage
  );
}

/** Logo image for a studio header, whether or not it has its own color theme. */
export function studioLogo(
  slug: string | null | undefined
): StudioConfig['logo'] | StudioTheme['logo'] {
  const config = studioConfig(slug);
  return config.logo ?? config.theme?.logo;
}

export function studioConfig(slug: string | null | undefined): StudioConfig {
  return (slug && STUDIOS[slug]) || {};
}

/** The studio's theme, or null for the standard Grozze look. */
export function studioTheme(
  slug: string | null | undefined
): StudioTheme | null {
  if (!STUDIO_THEMES_ENABLED) return null;
  return studioConfig(slug).theme ?? null;
}

/** The movie's art in this studio, or null for its standard images. */
export function studioArt(
  slug: string | null | undefined,
  movieId: string
): StudioArt | null {
  if (!STUDIO_THEMES_ENABLED || !slug) return null;
  return studioConfig(slug).art?.[movieId] ?? null;
}

/** Studio that announced this coming-soon movie (see `upcoming`), if any. */
export function studioOfUpcoming(movieId: string): string | null {
  for (const [slug, config] of Object.entries(STUDIOS))
    if (config.upcoming?.includes(movieId)) return slug;
  return null;
}

/** Display name of a registered distributor (its own slug when unknown). */
export function distributorName(slug: string): string {
  return DISTRIBUTORS.find((d) => d.slug === slug)?.name ?? slug;
}

/** CSS custom properties of a theme (see the tokens in globals.css). */
export function themeVariables(theme: StudioTheme): Record<string, string> {
  const vars: Record<string, string> = {
    '--color-lime': theme.colors.accent,
    '--color-lime-hover': theme.colors.accentHover,
    '--color-on-lime': theme.colors.onAccent,
    '--color-lime-soft': theme.colors.accentSoft,
    '--color-bg': theme.colors.bg,
    '--color-surface': theme.colors.surface,
    '--color-surface2': theme.colors.surface2,
    '--color-hero': theme.colors.hero,
  };
  if (theme.displayFont) vars['--font-display'] = theme.displayFont;
  if (theme.buttonRadius) vars['--radius-button'] = theme.buttonRadius;
  if (theme.badgeRadius) vars['--radius-badge'] = theme.badgeRadius;
  if (theme.badgeStyle === 'solid') {
    vars['--badge-bg'] = theme.colors.accent;
    vars['--badge-fg'] = theme.colors.onAccent;
    vars['--badge-border'] = theme.colors.accent;
  }
  return vars;
}
