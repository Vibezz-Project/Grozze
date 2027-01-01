import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CatalogPage } from '@/entities/catalog';
import { ClientOnly, JsonLd } from '@/shared/ui';
import { breadcrumbJsonLd } from '@/shared/lib/seo';
import { CinemaPage } from '@/features/cinemas';
import { CinemaPreview } from '@/features/prerender';
import { getCinemaShowtimes, PrefetchCinemaProgram } from '@/entities/movie';
import {
  cinemaJsonLd,
  cinemaPageMetadata,
  getCinemaForSeo,
} from '@/entities/cinema';

/**
 * Rendered on the first visit and then served from cache, refreshed at most
 * every 5 minutes (the catalog API's own cache), instead of on every request.
 */
export const revalidate = 300;

export function generateStaticParams() {
  return [];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return cinemaPageMetadata(await getCinemaForSeo(id), id);
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const cinema = await getCinemaForSeo(id);
  if (!cinema) notFound();
  // The same response as the cinema's own (Next asks the API once)
  const { movies, rows } = await getCinemaShowtimes(id);
  return (
    <>
      <JsonLd data={cinemaJsonLd(cinema, `/cinema/${id}`)} />
      <JsonLd
        data={breadcrumbJsonLd([
          ['Cinemas', '/cinemas'],
          [cinema.name, `/cinema/${id}`],
        ])}
      />
      <ClientOnly>
        {/* Sessions load alongside the catalog, not after it */}
        <PrefetchCinemaProgram cinemaId={id} />
      </ClientOnly>
      <CatalogPage
        preview={<CinemaPreview c={cinema} movies={movies} rows={rows} />}
      >
        <CinemaPage id={id} />
      </CatalogPage>
    </>
  );
}
