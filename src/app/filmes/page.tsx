import type { Metadata } from 'next';
import { pageMetadata } from '@/shared/lib/seo';
import { Suspense } from 'react';
import { CatalogPage } from '@/entities/catalog';
import { CatalogApp } from '@/features/movies';
import { moviesPreview } from '@/features/prerender';

export const metadata: Metadata = pageMetadata({
  title: 'Filmes em cartaz',
  path: '/filmes',
  keywords: [
    'filmes em cartaz hoje',
    'filmes no cinema',
    'pré-venda de ingressos',
  ],
  description:
    'Veja os filmes em cartaz e em pré-venda, filtre por gênero e encontre os horários das sessões nos cinemas perto de você.',
});

/** Rebuilt at most every 5 minutes (the catalog API's own cache). */
export const revalidate = 300;

export default async function Page() {
  return (
    <CatalogPage preview={await moviesPreview()}>
      <Suspense>
        <CatalogApp />
      </Suspense>
    </CatalogPage>
  );
}
