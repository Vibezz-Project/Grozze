'use client';

import type { ReactNode } from 'react';
import { ClientOnly } from '@/shared/ui';
import { CatalogGate } from './CatalogGate';

/**
 * A page that reads the catalog in the browser, with its content already in
 * the HTML: `preview` (rendered on the server) is what visitors and search
 * engines get first, and it stays until the interactive page can take over.
 * Without a preview the page opens on the loader.
 */
export function CatalogPage({
  preview,
  loading,
  children,
}: {
  preview: ReactNode;
  /** Shown while loading when there is no preview (e.g. a page skeleton). */
  loading?: ReactNode;
  children: ReactNode;
}) {
  return (
    <ClientOnly fallback={preview}>
      <CatalogGate fallback={preview ?? loading} seamless={!!preview}>
        {children}
      </CatalogGate>
    </ClientOnly>
  );
}
