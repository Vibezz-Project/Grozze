'use client';

import { useEffect } from 'react';
import { cinema } from '@/entities/cinema';
import { track, withUtm } from '@/shared/lib/analytics';
import { dateLabel } from '@/shared/lib/date';
import { movie, useCinemaProgram } from '@/entities/movie';
import { useAppStore } from '@/shared/store';
import { MoviePoster } from '../components';
import { FilmLoader, Icon, LinkButton } from '@/shared/ui';

export function SessionDialog({ sessionId }: { sessionId: string }) {
  const content = useAppStore((s) => s.content);
  // Session ids are "movie|cinema|date|room|time" (see `sessionRows`): the
  // session is found in that cinema's program, shared with the cinema page
  // and the city lists (no extra request to the catalog per session)
  const cinemaId = String(sessionId || '').split('|')[1] ?? '';
  const { data, isPending } = useCinemaProgram(cinemaId);
  const session = data?.rows.find((item) => item.id === sessionId);
  const film = session && movie(session.movie, content);
  const theater = session && cinema(session.theater);
  const params = session &&
    film && {
      movie_id: film.id,
      movie_title: film.t,
      movie_genre: film.genre,
      movie_distributor: film.distLabel,
      cinema_id: session.theater,
      cinema_name: theater?.name,
      cinema_network: theater?.network,
      city: theater?.city,
      uf: theater?.uf,
      session_date: session.date,
      session_time: session.time,
      session_format: session.tech,
      session_language: session.lang,
      seller: session.seller || theater?.network,
    };
  // Once per session shown (not on every re-render)
  const shownId = params ? sessionId : null;
  useEffect(() => {
    if (shownId && params) track('select_session', params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownId]);

  if (isPending && cinemaId)
    return <FilmLoader label="Carregando sessão…" compact />;
  if (!session || !film) return <p>Essa sessão não está disponível.</p>;
  // Tagged so the seller can tell (and report back) the sales from here
  const purchaseUrl =
    session.purchaseUrl &&
    withUtm(session.purchaseUrl, { utm_content: film.id });

  const seller = session.seller || theater?.network || '';
  const details = [
    [dateLabel(session.date), session.time, session.room],
    [session.tech, session.lang],
  ].map((line) => line.filter(Boolean).join(' • '));

  return (
    <div>
      <p className="eyebrow text-[11px] tracking-[0.17em] uppercase font-extrabold text-lime mb-2">
        Confirme a sessão
      </p>
      <div className="flex items-start gap-4 pr-10">
        <MoviePoster
          m={film}
          className="w-[62px] shrink-0 rounded-[9px] max-sm:w-[52px]"
        />
        <div className="min-w-0">
          <h2 className="text-[26px] leading-[1.15] tracking-tight m-0 mb-1 max-sm:text-[21px]">
            {film.t}
          </h2>
          <p className="text-muted m-0 text-sm">{theater?.name || 'Cinema'}</p>
        </div>
      </div>
      <p className="mt-5 mb-1 text-[17px] font-bold">{details[0]}</p>
      <p className="m-0 text-[15px] text-muted">{details[1]}</p>
      <p className="mt-4 mb-0 text-xs text-faint">
        {dateLabel(session.date, true)}. Horários sujeitos a alteração pelo
        cinema.
      </p>
      {/* Pinned to the bottom of the phone sheet, above the gesture bar; the
          details scroll under it with large text or a short screen */}
      <div className="mt-6 max-sm:sticky max-sm:bottom-0 max-sm:-mx-5 max-sm:px-5 max-sm:pt-4 max-sm:pb-[calc(16px+env(safe-area-inset-bottom))] max-sm:bg-surface max-sm:border-t max-sm:border-line">
        {session.purchaseUrl ? (
          <LinkButton
            primary
            full
            href={purchaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() =>
              track('ticket_click', {
                ...params,
                outbound_url: purchaseUrl,
              })
            }
          >
            Comprar {seller ? `na ${seller}` : 'ingresso'}{' '}
            <Icon name="arrow" className="w-4 h-4" />
          </LinkButton>
        ) : (
          <p className="m-0 text-sm text-muted">
            A venda desta sessão não está disponível online.
          </p>
        )}
        {session.purchaseUrl && (
          <p className="mt-2.5 mb-0 text-xs text-muted">
            Compra feita no site {seller ? `da ${seller}` : 'do cinema'}.
          </p>
        )}
      </div>
    </div>
  );
}
