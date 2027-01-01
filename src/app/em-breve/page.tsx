import type { Metadata } from 'next';
import { pageMetadata } from '@/shared/lib/seo';
import { CatalogPage } from '@/entities/catalog';
import { ComingSoonApp } from '@/features/movies';
import { comingSoonPreview } from '@/features/prerender';

export const metadata: Metadata = pageMetadata({
  title: 'Em breve nos cinemas',
  path: '/em-breve',
  keywords: [
    'próximas estreias',
    'filmes que vão estrear',
    'lançamentos do mês',
  ],
  description:
    'Próximas estreias nos cinemas: datas de lançamento, trailers e pré-vendas dos filmes que estão chegando.',
});

/** Rebuilt at most every 5 minutes (the catalog API's own cache). */
export const revalidate = 300;

export default async function Page() {
  return (
    <CatalogPage preview={await comingSoonPreview()}>
      <ComingSoonApp />
    </CatalogPage>
  );
}
