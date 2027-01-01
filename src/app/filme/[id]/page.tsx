import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CatalogPage } from '@/entities/catalog';
import { ClientOnly, JsonLd } from '@/shared/ui';
import { breadcrumbJsonLd } from '@/shared/lib/seo';
import { MoviePage } from '@/features/movies';
import { MoviePreview } from '@/features/prerender';
import {
  getMovieForSeo,
  movieJsonLd,
  moviePageMetadata,
  PrefetchMovieShowtimes,
} from '@/entities/movie';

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
  return moviePageMetadata(await getMovieForSeo(id), id);
}

export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const movie = await getMovieForSeo(id);
  if (!movie) notFound();
  return (
    <>
      <JsonLd data={movieJsonLd(movie, `/filme/${id}`)} />
      <JsonLd
        data={breadcrumbJsonLd([
          ['Filmes', '/filmes'],
          [movie.t, `/filme/${id}`],
        ])}
      />
      <ClientOnly>
        {/* Sessions load alongside the catalog, not after it */}
        <PrefetchMovieShowtimes movieId={id} />
      </ClientOnly>
      <CatalogPage preview={<MoviePreview m={movie} />}>
        <MoviePage id={id} known={movie} />
      </CatalogPage>
    </>
  );
}
