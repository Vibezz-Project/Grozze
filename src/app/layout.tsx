import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import { preconnect } from 'react-dom';
import { GTM_ID, gtmBootstrapScript } from '@/shared/lib/analytics';
import { GROZZE_API_URL, IS_PREVIEW } from '@/shared/api';
import './globals.css';
import { AppShell } from '@/features/shell';
import {
  BRAND_BG,
  ogImage,
  SEO_ENV,
  SITE_DESCRIPTION,
  SITE_KEYWORDS,
  SITE_NAME,
  SITE_URL,
  twitterAt,
} from '@/shared/lib/seo';

const twitterHandle = twitterAt(SEO_ENV.twitterHandle);

export const metadata: Metadata = {
  // Relative URLs in every page's metadata (images, canonicals) resolve here
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: SITE_KEYWORDS,
  authors: [{ name: SITE_NAME, url: SITE_URL }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  category: 'entertainment',
  // Other sites see where visitors came from, but not the full page address
  referrer: 'strict-origin-when-cross-origin',
  // Public pages may show large image previews and full snippets in search
  // (pages with `noindex` override this, see `pageMetadata`)
  robots: IS_PREVIEW
    ? { index: false, follow: false }
    : {
        index: true,
        follow: true,
        googleBot: {
          index: true,
          follow: true,
          'max-image-preview': 'large',
          'max-snippet': -1,
          'max-video-preview': -1,
        },
      },
  openGraph: {
    siteName: SITE_NAME,
    locale: 'pt_BR',
    type: 'website',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [ogImage()],
  },
  twitter: {
    card: 'summary_large_image',
    title: SITE_NAME,
    description: SITE_DESCRIPTION,
    images: [ogImage()],
    ...(twitterHandle && { site: twitterHandle, creator: twitterHandle }),
  },
  ...(SEO_ENV.facebookAppId && {
    facebook: { appId: SEO_ENV.facebookAppId },
  }),
  // Ownership tags for Google Search Console and Bing Webmaster Tools
  verification: {
    ...(SEO_ENV.googleVerification && {
      google: SEO_ENV.googleVerification,
    }),
    ...(SEO_ENV.bingVerification && {
      other: { 'msvalidate.01': SEO_ENV.bingVerification },
    }),
  },
  // "Add to home screen" on iOS opens it like an app, with the brand name
  appleWebApp: {
    capable: true,
    title: SITE_NAME,
    statusBarStyle: 'black-translucent',
  },
  formatDetection: { telephone: false, address: false, email: false },
  other: {
    'msapplication-TileColor': BRAND_BG,
  },
};

/** The site is dark only: browser chrome and form controls match it. */
export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: BRAND_BG,
  colorScheme: 'dark',
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  // Every page reads the catalog from the API: open that connection while the
  // HTML is still arriving (with credentials, as the API requests are made)
  if (!IS_PREVIEW)
    preconnect(new URL(GROZZE_API_URL).origin, {
      crossOrigin: 'use-credentials',
    });
  return (
    <html lang="pt-BR">
      <body className="bg-bg text-app-text">
        {/* Google Tag Manager under Consent Mode: measurement stays denied
            until the visitor accepts the optional cookies (see analytics.ts) */}
        {/* The test copy is never measured: it would mix with the real site */}
        {!IS_PREVIEW && (
          <>
            <Script id="gtm" strategy="afterInteractive">
              {gtmBootstrapScript()}
            </Script>
            <noscript>
              <iframe
                src={`https://www.googletagmanager.com/ns.html?id=${GTM_ID}`}
                height="0"
                width="0"
                style={{ display: 'none', visibility: 'hidden' }}
                title="Google Tag Manager"
              />
            </noscript>
          </>
        )}
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
