import { movieList } from '@/features/movies';
import { loadMovies } from '../lib';
import { PreviewGrid } from './PreviewCard';
import { PreviewPage } from './PreviewPage';

/** /filmes before the visitor's city is known: the national list. */
export async function moviesPreview() {
  const catalog = await loadMovies();
  if (!catalog) return null;
  const list = movieList(catalog.content);
  return (
    <PreviewPage title="Filmes">
      {/* Where the search and the filters go */}
      <div className="min-h-[52px] max-sm:min-h-[104px] mb-5" />
      <div className="text-[13px] text-muted mb-4">
        {list.length} {list.length === 1 ? 'filme' : 'filmes'}
      </div>
      <PreviewGrid list={list} />
    </PreviewPage>
  );
}
