import Link from 'next/link';
import { loadCinemas } from '../lib';
import { PreviewPage } from './PreviewPage';

/** /cinemas before the visitor's city is known: every cinema, by city. */
export async function cinemasPreview() {
  const cinemas = await loadCinemas();
  if (!cinemas) return null;
  return (
    <PreviewPage title="Cinemas">
      <div className="skeleton min-h-[52px] max-sm:min-h-12 rounded-2xl border border-line mb-5" />
      <div className="grid grid-cols-[0.95fr_1.05fr] max-md:grid-cols-1 gap-6.5">
        <div className="skeleton h-[440px] max-md:h-[280px] border border-line rounded-[20px]" />
        <div className="grid gap-3 content-start">
          {cinemas.map((c) => (
            <Link
              key={c.id}
              href={`/cinema/${c.id}`}
              prefetch={false}
              className="block border border-line bg-surface rounded-[17px] p-5 min-w-0 max-sm:p-4 max-sm:rounded-2xl"
            >
              <h2 className="text-xl max-sm:text-lg leading-[1.25] -tracking-[0.025em] m-0 mb-1.5">
                {c.name}
              </h2>
              <p className="text-muted text-[13px] max-sm:text-xs m-0">
                {[c.city, c.uf].filter(Boolean).join(', ')}
              </p>
            </Link>
          ))}
        </div>
      </div>
    </PreviewPage>
  );
}
