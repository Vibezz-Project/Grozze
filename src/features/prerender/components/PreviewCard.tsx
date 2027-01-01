import Link from 'next/link';
import { movieHref, status, statusLabel, type Movie } from '@/entities/movie';
import { RemoteImage } from '@/shared/ui';

/**
 * A movie card without its controls (save, "Quero ver"): same size and look
 * as `MovieCard`. `image` off leaves only the tinted poster box, so a long
 * list doesn't weigh on the HTML.
 */
export function PreviewCard({
  m,
  image = true,
}: {
  m: Movie;
  image?: boolean;
}) {
  const href = movieHref(m.id);
  const label = statusLabel(m);
  return (
    <article className="movie-card min-w-0 relative">
      <div className="poster-box relative min-w-0 isolate">
        <Link
          className="block"
          href={href}
          prefetch={false}
          aria-label={`Ver ${m.t}`}
        >
          <div
            className="art relative min-w-0 isolate aspect-2/3 rounded-2xl overflow-hidden"
            style={{
              background: `radial-gradient(circle at 70% 20%, ${m.colors?.[0] || '#355740'}, transparent 53%), linear-gradient(140deg, #20382d, #0d1612)`,
            }}
          >
            {image && m.poster && (
              <RemoteImage
                src={m.poster}
                alt={`Pôster de ${m.t}`}
                fill
                sizes="(max-width: 640px) 45vw, 220px"
                quality={60}
                className="object-cover z-[1]"
              />
            )}
          </div>
        </Link>
        {label && (
          <span className="poster-label absolute left-2 top-2 z-[2] text-[10px] font-extrabold badge px-2 py-1 whitespace-nowrap overflow-hidden text-ellipsis max-w-[calc(100%-16px)]">
            {label}
          </span>
        )}
      </div>
      <h3 className="text-[15px] leading-[1.27] mt-2.5 mb-1 break-words whitespace-normal">
        <Link href={href} prefetch={false}>
          {m.t}
        </Link>
      </h3>
      <p className="text-xs text-muted m-0 leading-relaxed">
        {status(m) === 'soon' ? m.distLabel : m.genre}
      </p>
    </article>
  );
}

/** Cards that get their poster in a grid: about the first two screens. */
const WITH_IMAGE = 24;

/** The movie grid of the list pages. */
export function PreviewGrid({ list }: { list: Movie[] }) {
  return (
    <div className="grid grid-cols-6 max-lg:grid-cols-5 max-md:grid-cols-4 max-sm:grid-cols-2 gap-x-4 gap-y-6 max-sm:gap-x-3.5 max-sm:gap-y-5.5">
      {list.map((m, index) => (
        <PreviewCard key={m.id} m={m} image={index < WITH_IMAGE} />
      ))}
    </div>
  );
}
