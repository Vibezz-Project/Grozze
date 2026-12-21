import type { MetadataRoute } from 'next';
import {
  BRAND_BG,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_TAGLINE,
} from '@/shared/lib/seo';

/**
 * Web app manifest: name, colors and icons used when the site is added to
 * a phone's home screen (and by Chrome/Android for the install prompt).
 */
export default function manifest(): MetadataRoute.Manifest {
  return {
    id: '/',
    name: `${SITE_NAME} · ${SITE_TAGLINE}`,
    short_name: SITE_NAME,
    description: SITE_DESCRIPTION,
    lang: 'pt-BR',
    dir: 'ltr',
    start_url: '/',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: BRAND_BG,
    theme_color: BRAND_BG,
    categories: ['entertainment', 'lifestyle'],
    icons: [
      {
        src: '/icons/icon-192.png',
        sizes: '192x192',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'any',
      },
      {
        src: '/icons/icon-maskable-512.png',
        sizes: '512x512',
        type: 'image/png',
        purpose: 'maskable',
      },
    ],
    shortcuts: [
      { name: 'Filmes em cartaz', url: '/filmes/' },
      { name: 'Cinemas', url: '/cinemas/' },
      { name: 'Em breve', url: '/em-breve/' },
    ],
  };
}
