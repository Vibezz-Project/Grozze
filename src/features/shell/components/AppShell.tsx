'use client';

import { ViewTransition } from 'react';
import { IS_PREVIEW, QueryProvider } from '@/shared/api';
import { ClientOnly } from '@/shared/ui';
import { Header } from './Header';
import { Footer } from './Footer';
import { BottomNav } from './BottomNav';
import { CookieBanner } from './CookieBanner';
import { DialogRoot } from './DialogRoot';
import { SessionBootstrap } from './SessionBootstrap';
import { ConsentModeSync } from './ConsentModeSync';
import { AnalyticsBridge } from './AnalyticsBridge';
import { PageViewTracker } from './PageViewTracker';
import { InteractionTracker } from './InteractionTracker';
import { GzTracker } from './GzTracker';
import { AutoLocation } from './AutoLocation';
import { PreviewBadge } from './PreviewBadge';
import { Toast } from './Toast';

/**
 * Site chrome, mounted once in the root layout. Only the chrome itself
 * (header, footer, dialogs, toast) skips SSR — it depends on client-only
 * state (login, favorites, consent) read from the browser. Page content
 * (`children`) is rendered normally: static pages (legal, FAQ) stay real
 * server-rendered HTML, while personalization-heavy feature pages opt into
 * `ClientOnly` themselves (see `shared/ui/ClientOnly`), same split the
 * former Astro version had between plain pages and `client:only` islands.
 */
export function AppShell({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <ClientOnly>
        <SessionBootstrap />
        <AutoLocation />
        <ConsentModeSync />
        <AnalyticsBridge />
        <PageViewTracker />
        <InteractionTracker />
        <GzTracker />
      </ClientOnly>
      <ClientOnly>
        <Header />
      </ClientOnly>
      <main id="app" className="min-h-svh">
        {/* Page changes: the old page leaves and the new one arrives (see
            `.page` in globals.css). Header and footer stay put. */}
        <ViewTransition default="page">{children}</ViewTransition>
      </main>
      <ClientOnly>
        <Footer />
        <BottomNav />
        <div id="movie-sticky" />
        {/* Nothing is measured in the test copy: no consent to ask for */}
        {!IS_PREVIEW && <CookieBanner />}
        <DialogRoot />
        <Toast />
        {IS_PREVIEW && <PreviewBadge />}
      </ClientOnly>
    </QueryProvider>
  );
}
