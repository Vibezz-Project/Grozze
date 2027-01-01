import Link from 'next/link';
import type { Cinema } from '@/entities/cinema';
import { movieHref, type Movie, type Showtime } from '@/entities/movie';
import { openShowtimes } from '@/features/movies';
import { dateLabel } from '@/shared/lib/date';

/** "Sala 3 · 2D · Dublado" → its times, in the order they come. */
function byRoom(rows: Showtime[]): [string, string[]][] {
  const rooms = new Map<string, string[]>();
  for (const row of rows) {
    const room = [row.room, row.tech, row.lang].filter(Boolean).join(' · ');
    rooms.set(room, [...(rooms.get(room) ?? []), row.time]);
  }
  return [...rooms];
}

/**
 * A cinema page before its JavaScript runs: name, address and the sessions
 * of its next day, as `CinemaPage` shows them but without the controls.
 */
export function CinemaPreview({
  c,
  movies,
  rows,
}: {
  c: Cinema;
  movies: Movie[];
  rows: Showtime[];
}) {
  const open = openShowtimes(rows);
  const date = open.map((row) => row.date).sort()[0];
  const today = open.filter((row) => row.date === date);
  const tags = [
    [c.city, c.uf].filter(Boolean).join(' · '),
    c.roomCount ? `${c.roomCount} ${c.roomCount === 1 ? 'sala' : 'salas'}` : '',
    ...c.phones,
  ].filter(Boolean);
  return (
    <div className="page pt-[120px] max-sm:pt-[101px] pb-13 min-h-[65vh]">
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto">
        <header className="mb-6.5">
          <p className="text-[11px] tracking-[0.17em] uppercase font-extrabold text-lime mb-2">
            {c.network}
          </p>
          <h1 className="font-bold text-[48px] max-sm:text-[36px] -tracking-[0.05em] leading-[1.05] mb-3">
            {c.name}
          </h1>
          <p className="text-muted text-[15px] mb-3">{c.address}</p>
          <div className="flex gap-2 flex-wrap">
            {tags.map((tag) => (
              <span
                key={tag}
                className="text-xs px-2.5 py-1.5 border border-line rounded-full text-[#bec9bf]"
              >
                {tag}
              </span>
            ))}
          </div>
        </header>
        {/* Where the cinema's buttons go */}
        <div aria-hidden className="h-11 max-sm:h-[108px] mb-6" />
        {date && (
          <section>
            <h2 className="text-[32px] tracking-tight mb-5">
              Sessões de {dateLabel(date, true)}
            </h2>
            {movies.map((m) => {
              const sessions = today.filter((row) => row.movie === m.id);
              if (!sessions.length) return null;
              return (
                <article
                  key={m.id}
                  className="py-5.5 border-t border-line first-of-type:border-0"
                >
                  <h3 className="text-[21px] max-sm:text-lg leading-tight m-0 mb-1">
                    <Link href={movieHref(m.id)} prefetch={false}>
                      {m.t}
                    </Link>
                  </h3>
                  <p className="text-[13px] text-muted m-0">
                    {[m.genre, m.dur].filter(Boolean).join(' · ')}
                  </p>
                  {byRoom(sessions).map(([room, times]) => (
                    <p key={room} className="text-sm mt-2 mb-0">
                      <span className="text-muted">{room}:</span>{' '}
                      {times.join(', ')}
                    </p>
                  ))}
                </article>
              );
            })}
          </section>
        )}
      </div>
    </div>
  );
}
