import type { Metadata } from 'next';
import { pageMetadata } from '@/shared/lib/seo';
import { CatalogPage } from '@/entities/catalog';
import { CinemasApp, CinemasSkeleton } from '@/features/cinemas';
import { cinemasPreview } from '@/features/prerender';

export const metadata: Metadata = pageMetadata({
  title: 'Cinemas',
  path: '/cinemas',
  keywords: [
    'cinemas na minha cidade',
    'salas de cinema',
    'endereço de cinema',
  ],
  description:
    'Encontre cinemas na sua cidade e veja endereço, salas e a programação de cada um com os horários das sessões.',
});

/** Rebuilt at most every 5 minutes (the catalog API's own cache). */
export const revalidate = 300;

export default async function Page() {
  return (
    <CatalogPage preview={await cinemasPreview()} loading={<CinemasSkeleton />}>
      <CinemasApp />
    </CatalogPage>
  );
}
