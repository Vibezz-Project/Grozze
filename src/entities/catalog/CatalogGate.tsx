'use client';

import { useState, type ReactNode } from 'react';
import { useMovieOverridesQuery } from '@/entities/movie';
import { useCatalogQuery } from './useCatalogQuery';
import { Button, FilmLoader } from '@/shared/ui';

/**
 * Renders children once the catalog (movies + cinemas) has loaded from the
 * API, so they can use the synchronous resolvers (`movie`, `cinema`...).
 * Also waits for the CMS overrides, so edited movies never flash their
 * source data; if those fail, the catalog shows unedited.
 * `compact` fits inside dialogs instead of filling a page.
 */
export function CatalogGate({
  children,
  compact = false,
  fallback,
  seamless = false,
}: {
  children: ReactNode;
  compact?: boolean;
  /** Shown while loading instead of the generic loader (e.g. a page skeleton). */
  fallback?: ReactNode;
  /** `fallback` already shows the page's content: swap it without a fade. */
  seamless?: boolean;
}) {
  const { data, error, refetch, isFetching } = useCatalogQuery();
  const overrides = useMovieOverridesQuery();
  // Overrides answered once (or failed once): later gates (dialogs) don't
  // wait for a refetch, so a down API never stalls every screen
  const overridesSettled =
    overrides.data !== undefined || overrides.errorUpdateCount > 0;
  const ready = !!data && overridesSettled;
  // Ready on the first render (catalog cached): the page transition already
  // animates it. Otherwise it fades in over the loader instead of popping in
  const [readyAtMount] = useState(ready);
  if (ready)
    return (
      <div className={readyAtMount || seamless ? undefined : 'animate-page-in'}>
        {children}
      </div>
    );
  if (fallback && !error) return <>{fallback}</>;

  const placeholder = error ? (
    <CatalogError
      error={error}
      isRetrying={isFetching}
      onRetry={() => refetch()}
    />
  ) : (
    <FilmLoader label="Carregando filmes e cinemas…" compact={compact} />
  );

  if (compact) return <div className="text-muted text-sm">{placeholder}</div>;
  return (
    <div className="page pt-[120px] pb-13 min-h-[65vh]">
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto border border-line rounded-app p-6 bg-surface text-muted">
        {placeholder}
      </div>
    </div>
  );
}

/** Load failure message with a retry button. */
function CatalogError({
  error,
  isRetrying,
  onRetry,
}: {
  error: unknown;
  isRetrying: boolean;
  onRetry: () => void;
}) {
  return (
    <div role="alert">
      <h1 className="text-app-text text-[23px] tracking-tight m-0 mb-2">
        Não foi possível carregar o catálogo
      </h1>
      <p className="mb-4">
        {error instanceof Error ? error.message : 'Tente novamente.'}
      </p>
      <Button onClick={onRetry} disabled={isRetrying}>
        {isRetrying ? 'Tentando…' : 'Tentar novamente'}
      </Button>
    </div>
  );
}
