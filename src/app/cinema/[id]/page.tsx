import type { Metadata } from 'next';
import { IS_PREVIEW } from '@/shared/api';
import { ANY_ID } from '@/shared/lib/anyId';
import { CatalogGate } from '@/entities/catalog';
import { ClientOnly, JsonLd } from '@/shared/ui';
import { breadcrumbJsonLd } from '@/shared/lib/seo';
import { CinemaPage } from '@/features/cinemas';
import { PrefetchCinemaProgram } from '@/entities/movie';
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
  return IS_PREVIEW ? [{ id: ANY_ID }] : [];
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
  return (
    <>
      {cinema && <JsonLd data={cinemaJsonLd(cinema, `/cinema/${id}`)} />}
      {cinema && (
        <JsonLd
          data={breadcrumbJsonLd([
            ['Cinemas', '/cinemas'],
            [cinema.name, `/cinema/${id}`],
          ])}
        />
      )}
      <ClientOnly>
        {/* Sessions load alongside the catalog, not after it */}
        <PrefetchCinemaProgram cinemaId={id} />
        <CatalogGate>
          <CinemaPage id={id} />
        </CatalogGate>
      </ClientOnly>
    </>
  );
}
