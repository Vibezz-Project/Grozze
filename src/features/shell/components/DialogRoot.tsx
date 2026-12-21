'use client';

import { useEffect, useRef, useState, type ReactNode } from 'react';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/shared/store';
import { CatalogGate } from '@/entities/catalog';
import { FilmLoader } from '@/shared/ui';
import type { AccountHubTab } from '@/features/account';
import { DialogShell } from './DialogShell';

/*
 * Each dialog's code (forms, validation, players) loads when it is first
 * opened, so none of it weighs on the page's first load. `preloadDialogs`
 * fetches them all once the page is idle, so later they open instantly.
 */
const loading = () => <FilmLoader label="Carregando…" compact />;
const loaders = {
  auth: () => import('@/features/auth').then((m) => m.AuthDialog),
  session: () => import('@/features/movies').then((m) => m.SessionDialog),
  trailer: () => import('@/features/movies').then((m) => m.TrailerDialog),
  prices: () => import('@/features/cinemas').then((m) => m.PricesDialog),
  accountHub: () =>
    import('@/features/account').then((m) => m.AccountHubDialog),
  location: () => import('../dialogs').then((m) => m.LocationDialog),
  consent: () => import('../dialogs').then((m) => m.ConsentDialog),
  menu: () => import('../dialogs').then((m) => m.MenuDialog),
  nearby: () => import('../dialogs').then((m) => m.NearbyCitiesDialog),
  now: () => import('../dialogs').then((m) => m.NowDialog),
  search: () => import('../dialogs').then((m) => m.SearchDialog),
};
const AuthDialog = dynamic(loaders.auth, { loading });
const SessionDialog = dynamic(loaders.session, { loading });
const TrailerDialog = dynamic(loaders.trailer, { loading });
const PricesDialog = dynamic(loaders.prices, { loading });
const AccountHubDialog = dynamic(loaders.accountHub, { loading });
const LocationDialog = dynamic(loaders.location, { loading });
const ConsentDialog = dynamic(loaders.consent, { loading });
const MenuDialog = dynamic(loaders.menu, { loading });
const NearbyCitiesDialog = dynamic(loaders.nearby, { loading });
const NowDialog = dynamic(loaders.now, { loading });
const SearchDialog = dynamic(loaders.search, { loading });

/** Time after load before the dialogs' code is fetched in the background. */
const PRELOAD_DELAY_MS = 4000;

/** Fetches every dialog's code while the browser is idle (errors are ignored). */
function preloadDialogs() {
  for (const load of Object.values(loaders)) load().catch(() => null);
}

/** Accessible name of each dialog, keyed by dialog id. */
const LABELS: Record<string, string> = {
  auth: 'Entrar',
  session: 'Confirmação da sessão',
  trailer: 'Trailer',
  location: 'Localização',
  'nearby-cities': 'Cidades próximas',
  consent: 'Preferências de cookies',
  menu: 'Menu principal',
  now: 'Começando agora',
  search: 'Buscar',
  prices: 'Preços',
  'account-hub': 'Sua conta neste estúdio',
};

/** Length of the exit animations (`animate-*-out` in globals.css). */
const DIALOG_EXIT_MS = 200;

/** Dialogs that don't read the catalog open without waiting for the API. */
const CATALOG_FREE = new Set(['consent', 'menu']);

export function DialogRoot() {
  const dialog = useAppStore((s) => s.dialog);
  const closeDialog = useAppStore((s) => s.closeDialog);
  const pathname = usePathname();

  // After the page has settled, so it never competes with the first load
  useEffect(() => {
    const timer = setTimeout(() => {
      if ('requestIdleCallback' in window) requestIdleCallback(preloadDialogs);
      else preloadDialogs();
    }, PRELOAD_DELAY_MS);
    return () => clearTimeout(timer);
  }, []);

  // The dialog on screen: the open one, or the one just closed while its
  // exit animation plays (however it was closed: button, Escape, a store
  // action). Updated during render, React's way of deriving from a prop.
  const [shown, setShown] = useState(dialog);
  if (dialog && dialog !== shown) setShown(dialog);
  const closing = !dialog && !!shown;
  useEffect(() => {
    if (!closing) return;
    const timer = setTimeout(() => setShown(null), DIALOG_EXIT_MS);
    return () => clearTimeout(timer);
  }, [closing]);

  // Navigation no longer reloads the page, so a link inside a dialog (menu,
  // search...) must close it; the login dialog keeps a pending favorite.
  // Only on an actual route change: not on mount, where it would close a
  // dialog opened by another component (the first-visit location question)
  const lastPathname = useRef(pathname);
  useEffect(() => {
    if (lastPathname.current === pathname) return;
    lastPathname.current = pathname;
    useAppStore.getState().closeDialog({ keepPending: true });
  }, [pathname]);

  if (!shown) return null;
  const dialogProps = shown.props || {};

  let content: ReactNode = null;
  switch (shown.id) {
    case 'auth':
      content = <AuthDialog signup={!!dialogProps.signup} />;
      break;
    case 'session':
      content = <SessionDialog sessionId={dialogProps.sessionId as string} />;
      break;
    case 'trailer':
      content = <TrailerDialog movieId={dialogProps.movieId as string} />;
      break;
    case 'location':
      content = <LocationDialog />;
      break;
    case 'nearby-cities':
      content = <NearbyCitiesDialog />;
      break;
    case 'consent':
      content = <ConsentDialog />;
      break;
    case 'menu':
      content = <MenuDialog />;
      break;
    case 'now':
      content = <NowDialog />;
      break;
    case 'search':
      content = (
        <SearchDialog scope={dialogProps.scope as string | undefined} />
      );
      break;
    case 'prices':
      content = <PricesDialog cinemaId={dialogProps.cinemaId as string} />;
      break;
    case 'account-hub':
      content = (
        <AccountHubDialog
          scope={dialogProps.scope as string}
          tab={dialogProps.tab as AccountHubTab | undefined}
        />
      );
      break;
    default:
      return null;
  }

  return (
    <DialogShell
      onClose={() => closeDialog()}
      label={LABELS[shown.id] || 'Diálogo'}
      wide={shown.id === 'now'}
      video={shown.id === 'trailer'}
      menu={shown.id === 'menu'}
      pinnedFooter={shown.id === 'session'}
      closing={closing}
    >
      {CATALOG_FREE.has(shown.id) ? (
        content
      ) : (
        <CatalogGate compact>{content}</CatalogGate>
      )}
    </DialogShell>
  );
}
