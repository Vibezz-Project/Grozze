import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { CatalogPage } from '@/entities/catalog';
import { ClientOnly } from '@/shared/ui';
import { MoviePage } from '@/features/movies';
import { MoviePreview } from '@/features/prerender';
import { FilmThemeStyle } from './FilmThemeStyle';
import {
  getMovieForSeo,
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

// Same movie as /filme/{id}: the metadata points there (canonical), so the
// hub's copy doesn't compete with it in search results
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  return moviePageMetadata(await getMovieForSeo(id), id);
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string; id: string }>;
}) {
  const { slug, id } = await params;
  const movie = await getMovieForSeo(id);
  // Unknown movie, or another studio's (same rule as `MoviePage`)
  if (!movie || movie.dist !== slug) notFound();
  return (
    <>
      {/* The page in the colors of the movie's poster */}
      <FilmThemeStyle slug={slug} id={id} />
      <ClientOnly>
        <PrefetchMovieShowtimes movieId={id} />
      </ClientOnly>
      <CatalogPage preview={<MoviePreview m={movie} scope={slug} />}>
        <MoviePage id={id} scope={slug} />
      </CatalogPage>
    </>
  );
}
