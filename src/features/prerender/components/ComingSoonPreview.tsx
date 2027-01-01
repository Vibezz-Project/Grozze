import { allMovies, upcoming } from '@/entities/movie';
import { MONTH_NAMES } from '@/shared/lib/date';
import { loadMovies } from '../lib';
import { PreviewGrid } from './PreviewCard';
import { PreviewPage } from './PreviewPage';

/** /em-breve with every month open (the page itself shows one at a time). */
export async function comingSoonPreview() {
  const catalog = await loadMovies();
  if (!catalog) return null;
  const list = allMovies(catalog.content)
    .filter(upcoming)
    .sort((a, b) => a.releaseDate.localeCompare(b.releaseDate));
  const months = [...new Set(list.map((m) => m.releaseDate.slice(0, 7)))];
  return (
    <PreviewPage title="Em breve">
      {/* Where the featured movie goes */}
      <div
        aria-hidden
        className="skeleton rounded-app min-h-[420px] max-sm:min-h-[380px] my-5"
      />
      {months.map((month) => (
        <section key={month} className="my-6">
          <h2 className="text-[26px] tracking-tight mb-4">
            {MONTH_NAMES[Number(month.slice(5)) - 1]} de {month.slice(0, 4)}
          </h2>
          <PreviewGrid
            list={list.filter((m) => m.releaseDate.startsWith(month))}
          />
        </section>
      ))}
    </PreviewPage>
  );
}
