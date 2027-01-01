import type { Metadata } from 'next';
import { PrefetchHomeBanners } from '@/entities/banner';
import { CatalogPage } from '@/entities/catalog';
import { ClientOnly, JsonLd } from '@/shared/ui';
import { HomeApp } from '@/features/home';
import { homePreview } from '@/features/prerender';
import {
  absoluteUrl,
  pageMetadata,
  SITE_DESCRIPTION,
  SITE_NAME,
  SEO_ENV,
  SITE_KEYWORDS,
  SITE_TAGLINE,
  SITE_URL,
} from '@/shared/lib/seo';

const HOME_TITLE = `${SITE_NAME} · ${SITE_TAGLINE}`;
const homeSeo = pageMetadata({ path: '/', description: SITE_DESCRIPTION });

// The shared preview gets the full title too, not just "Grozze"; the card
// itself stays the plain brand one
export const metadata: Metadata = {
  ...homeSeo,
  title: { absolute: HOME_TITLE },
  openGraph: { ...homeSeo.openGraph, title: HOME_TITLE },
  twitter: { ...homeSeo.twitter, title: HOME_TITLE },
};

/** Who publishes the site and what it is (schema.org). */
const siteJsonLd = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'Organization',
      '@id': `${SITE_URL}/#organization`,
      name: SITE_NAME,
      url: absoluteUrl('/'),
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/logo.png`,
        width: 1080,
        height: 300,
      },
      description: SITE_DESCRIPTION,
      ...(SEO_ENV.socialProfiles.length && {
        sameAs: SEO_ENV.socialProfiles,
      }),
    },
    {
      '@type': 'WebSite',
      '@id': `${SITE_URL}/#website`,
      name: SITE_NAME,
      url: absoluteUrl('/'),
      description: SITE_DESCRIPTION,
      inLanguage: 'pt-BR',
      keywords: SITE_KEYWORDS.join(', '),
      publisher: { '@id': `${SITE_URL}/#organization` },
    },
  ],
};

/** Rebuilt at most every 5 minutes (the catalog API's own cache). */
export const revalidate = 300;

export default async function Page() {
  return (
    <>
      <JsonLd data={siteJsonLd} />
      <ClientOnly>
        <PrefetchHomeBanners />
      </ClientOnly>
      <CatalogPage preview={await homePreview()}>
        <HomeApp />
      </CatalogPage>
    </>
  );
}
