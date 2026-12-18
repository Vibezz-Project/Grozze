import type { Metadata } from 'next';
import Script from 'next/script';
import { preconnect } from 'react-dom';
import { GTM_ID, gtmBootstrapScript } from '@/shared/lib/analytics';
import { GROZZE_API_URL } from '@/shared/api';
import './globals.css';
import { AppShell } from '@/features/shell';
import {
  ogImage,
  SITE_DESCRIPTION,
  SITE_NAME,
  SITE_URL,
} from '@/shared/lib/seo';

export const metadata: Metadata = {
  // Relative URLs in every page's metadata (images, canonicals) resolve here
  metadataBase: new URL(SITE_URL),
  title: {
    default: SITE_NAME,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  openGraph: {
    siteName: SITE_NAME,
    locale: 'pt_BR',
    type: 'website',
    images: [ogImage()],
  },
  twitter: { card: 'summary_large_image', images: [ogImage()] },
  formatDetection: { telephone: false, address: false, email: false },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  // Every page reads the catalog from the API: open that connection while the
  // HTML is still arriving (with credentials, as the API requests are made)
  preconnect(new URL(GROZZE_API_URL).origin, {
    crossOrigin: 'use-credentials',
  });
  return (
    <html lang="pt-BR">
      <body className="bg-bg text-app-text">
        {/* Google Tag Manager under Consent Mode: measurement stays denied
            until the visitor accepts the optional cookies (see analytics.ts) */}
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
        <AppShell>{children}</AppShell>
      </body>
    </html>
  );
}
