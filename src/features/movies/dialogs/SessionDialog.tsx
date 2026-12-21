'use client';

import { useEffect } from 'react';
import { cinema } from '@/entities/cinema';
import { track, withUtm } from '@/shared/lib/analytics';
import {
  codeOf,
  gzExhibitorClick,
  gzShowtimeSelect,
  type GzShowtime,
} from '@/shared/lib/gz';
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
  // Studio pages (gz contract): the session with catalog codes only
  const gzShowtime: GzShowtime | null = session
    ? {
        id: session.id,
        movie: session.movie,
        theater: session.theater,
        date: session.date,
        tech: session.tech,
        lang: session.lang,
        exhibitor_id: theater?.network ? codeOf(theater.network) : undefined,
      }
    : null;
  // Once per session shown (not on every re-render)
  const shownId = params ? sessionId : null;
  useEffect(() => {
    if (shownId && params) track('select_session', params);
    if (shownId && gzShowtime) gzShowtimeSelect(gzShowtime);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shownId]);

  if (isPending && cinemaId)
    return <FilmLoader label="Carregando sessão…" compact />;
  if (!session || !film) return <p>Essa sessão não está disponível.</p>;
  // Tagged so the seller can tell (and report back) the sales from here
  const purchaseUrl =
    session.purchaseUrl &&
    withUtm(session.purchaseUrl, { utm_content: film.id });

  // A link shared by other sessions of the cinema can't point at this one:
  // it opens the exhibitor's site, where the user picks the session again
  const sessionLink =
    !!session.purchaseUrl &&
    !data?.rows.some(
      (other) =>
        other.id !== session.id && other.purchaseUrl === session.purchaseUrl
    );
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
        {session.purchaseUrl && !sessionLink && (
          <p
            className="mt-0 mb-3 text-[13px] leading-snug text-app-text border border-lime/30 bg-lime-soft rounded-xl px-3.5 py-2.5"
            role="note"
          >
            Este link abre o site {seller ? `da ${seller}` : 'do exibidor'}, não
            a sessão. Lá, escolha {dateLabel(session.date)} às {session.time},{' '}
            {session.room}.
          </p>
        )}
        {session.purchaseUrl ? (
          <LinkButton
            primary
            full
            href={purchaseUrl}
            target="_blank"
            rel="noopener noreferrer"
            onClick={() => {
              track('ticket_click', {
                ...params,
                outbound_url: purchaseUrl,
                purchase_link: sessionLink ? 'session' : 'exhibitor_site',
              });
              if (gzShowtime)
                gzExhibitorClick(
                  gzShowtime,
                  sessionLink ? 'session' : 'exhibitor_home',
                  session.purchaseUrl
                );
            }}
          >
            {sessionLink
              ? `Comprar ${seller ? `na ${seller}` : 'ingresso'}`
              : `Ir para o site ${seller ? `da ${seller}` : 'do exibidor'}`}{' '}
            <Icon name="arrow" className="w-4 h-4" />
          </LinkButton>
        ) : (
          <p className="m-0 text-sm text-muted">
            A venda desta sessão não está disponível online.
          </p>
        )}
        {sessionLink && (
          <p className="mt-2.5 mb-0 text-xs text-muted">
            Compra feita no site {seller ? `da ${seller}` : 'do cinema'}.
          </p>
        )}
      </div>
    </div>
  );
}
