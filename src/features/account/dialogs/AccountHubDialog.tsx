'use client';

import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useQueries } from '@tanstack/react-query';
import { MoviePoster, openShowtimes } from '@/features/movies';
import {
  allMovies,
  cinemaProgramQuery,
  movie,
  movieHref,
  statusLabel,
} from '@/entities/movie';
import { cinema } from '@/entities/cinema';
import { DISTRIBUTORS } from '@/entities/distributor';
import { locationLabel } from '@/shared/lib/location';
import { useAppStore, useIsSaved } from '@/shared/store';
import { Button, TextLink } from '@/shared/ui';
import { Avatar, PreferencesForm } from '../components';

export type AccountHubTab = 'favoritos' | 'dados' | 'privacidade';

const TABS: [AccountHubTab, string][] = [
  ['favoritos', 'Favoritos'],
  ['dados', 'Dados e preferências'],
  ['privacidade', 'Privacidade'],
];

const ROW_CLASS =
  'flex items-center gap-3.5 border border-line rounded-2xl bg-surface p-3 min-w-0';
const REMOVE_CLASS =
  'shrink-0 min-h-10 px-3.5 rounded-button border border-line text-[13px] font-semibold text-muted hover:text-app-text hover:border-lime/40 press';
const SECTION_TITLE_CLASS = 'text-lg m-0 mb-1';

function Section({
  title,
  note,
  children,
}: {
  title: string;
  note?: string;
  children: ReactNode;
}) {
  return (
    <section className="mt-5 first:mt-0">
      <h3 className={SECTION_TITLE_CLASS}>{title}</h3>
      {note && <p className="text-[13px] text-muted m-0 mb-3">{note}</p>}
      {children}
    </section>
  );
}

/** The studio's saved movies, each removable here. */
function SavedMoviesList({
  scope,
  studioName,
}: {
  scope: string;
  studioName: string;
}) {
  const content = useAppStore((s) => s.content);
  const movieSaved = useIsSaved('movie');
  const applyFavorite = useAppStore((s) => s.applyFavorite);
  const saved = allMovies(content).filter(
    (m) => m.dist === scope && movieSaved(m.id)
  );

  return (
    <Section title={`Filmes salvos de ${studioName}`}>
      {saved.length ? (
        <ul
          className="grid gap-2.5 list-none p-0 m-0"
          data-list-id="studio_favorite_movies"
          data-list-name="Filmes salvos do estúdio"
        >
          {saved.map((m) => (
            <li
              key={m.id}
              className={ROW_CLASS}
              data-item-id={m.id}
              data-item-name={m.t}
              data-item-type="movie"
              data-item-category={m.genre?.split(',')[0]?.trim() || undefined}
              data-item-brand={m.distLabel || undefined}
            >
              <MoviePoster m={m} className="w-[46px] shrink-0 rounded-lg" />
              <div className="min-w-0 flex-1">
                <Link
                  href={movieHref(m.id, scope)}
                  className="font-bold leading-snug hover:text-lime break-words"
                >
                  {m.t}
                </Link>
                <p className="text-xs text-muted m-0 mt-0.5">
                  {statusLabel(m)}
                </p>
              </div>
              <button
                type="button"
                className={REMOVE_CLASS}
                onClick={() => applyFavorite('movie', m.id, false)}
                aria-label={`Remover ${m.t} dos favoritos`}
              >
                Remover
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted m-0">
          Nenhum filme de {studioName} salvo ainda. Use o coração ou “Quero ver”
          nos filmes.
        </p>
      )}
    </Section>
  );
}

/**
 * The account's favorite cinemas (the same in every studio and on the
 * Grozze site), the ones with sessions of this studio's movies first.
 */
function FavoriteCinemasList({
  scope,
  studioName,
}: {
  scope: string;
  studioName: string;
}) {
  const savedIds = useAppStore((s) => s.account?.savedCinemas) ?? [];
  const content = useAppStore((s) => s.content);
  const applyFavorite = useAppStore((s) => s.applyFavorite);
  const programs = useQueries({
    queries: savedIds.map((id) => cinemaProgramQuery(id)),
  });

  const rows = savedIds
    .map((id, index) => {
      const program = programs[index];
      const sessions = openShowtimes(program?.data?.rows).filter(
        (row) => movie(row.movie, content)?.dist === scope
      );
      return {
        id,
        theater: cinema(id) ?? program?.data?.cinema ?? null,
        sessions: sessions.length,
        loading: !!program?.isPending,
      };
    })
    // With sessions of the studio first (stable otherwise)
    .sort((a, b) => Number(b.sessions > 0) - Number(a.sessions > 0));

  return (
    <Section
      title="Cinemas favoritos"
      note={`Os mesmos da sua conta Grozze em qualquer estúdio. Os que têm sessões de ${studioName} vêm primeiro.`}
    >
      {rows.length ? (
        <ul
          className="grid gap-2.5 list-none p-0 m-0"
          data-list-id="studio_favorite_cinemas"
          data-list-name="Cinemas favoritos no estúdio"
        >
          {rows.map(({ id, theater, sessions, loading }) => {
            const name = theater?.name || 'Cinema';
            return (
              <li
                key={id}
                className={ROW_CLASS}
                data-item-id={id}
                data-item-name={name}
                data-item-type="cinema"
                data-item-category={theater?.network || undefined}
                data-item-brand={theater?.city || undefined}
              >
                <div className="min-w-0 flex-1">
                  <strong className="block leading-snug break-words">
                    {name}
                  </strong>
                  <p className="text-xs text-muted m-0 mt-0.5">
                    {theater?.city ? `${theater.city}, ${theater.uf}` : ''}
                  </p>
                  <p
                    className={`text-xs m-0 mt-1 font-semibold ${sessions ? 'text-lime' : 'text-faint'}`}
                  >
                    {loading
                      ? 'Verificando sessões…'
                      : sessions
                        ? `${sessions} ${sessions === 1 ? 'sessão' : 'sessões'} de ${studioName}`
                        : `Sem sessões de ${studioName} agora`}
                  </p>
                </div>
                <button
                  type="button"
                  className={REMOVE_CLASS}
                  onClick={() => applyFavorite('cinema', id, false)}
                  aria-label={`Remover ${name} dos favoritos`}
                >
                  Remover
                </button>
              </li>
            );
          })}
        </ul>
      ) : (
        <p className="text-sm text-muted m-0">
          Nenhum cinema favorito ainda. Use o coração na programação de um filme
          para colocar um cinema aqui.
        </p>
      )}
    </Section>
  );
}

function DataTab({ studioName }: { studioName: string }) {
  const profile = useAppStore((s) => s.profile())!;
  const location = useAppStore((s) => s.location);
  const openDialog = useAppStore((s) => s.openDialog);
  const logout = useAppStore((s) => s.logout);
  return (
    <>
      <Section title="Seus dados">
        <dl className="grid gap-2 m-0 text-sm">
          <div>
            <dt className="text-xs text-faint">Nome</dt>
            <dd className="m-0 break-words">{profile.name}</dd>
          </div>
          <div>
            <dt className="text-xs text-faint">E-mail</dt>
            <dd className="m-0 break-words">{profile.email}</dd>
          </div>
        </dl>
        <p className="text-[13px] text-muted mt-3 mb-0">
          É a mesma conta Grozze: você entra com ela em {studioName}, em outros
          estúdios e no site Grozze, sem criar outra.
        </p>
      </Section>
      <Section title="Cidade">
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <span className="text-sm">
            {locationLabel(location) || 'Nenhuma cidade escolhida'}
          </span>
          <Button small onClick={() => openDialog('location')}>
            Trocar cidade
          </Button>
        </div>
      </Section>
      <Section
        title="Idioma e formato"
        note="Priorizam as sessões compatíveis, sem esconder as outras."
      >
        <PreferencesForm showGenres={false} className="" />
      </Section>
      <div className="mt-5">
        <TextLink onClick={logout}>Sair da conta</TextLink>
      </div>
    </>
  );
}

/** Policies and requests open in a new tab, so the studio page stays put. */
function PrivacyTab() {
  const openDialog = useAppStore((s) => s.openDialog);
  const links: [string, string, string][] = [
    ['/privacidade', 'Política de Privacidade', 'Como seus dados são usados.'],
    ['/termos', 'Termos de uso', 'Regras de uso da Grozze.'],
    [
      '/newsletter',
      'Comunicações por e-mail',
      'Receber ou não novidades e estreias.',
    ],
    [
      '/contato',
      'Solicitações sobre seus dados',
      'Pedir acesso, correção ou exclusão dos seus dados.',
    ],
  ];
  return (
    <Section title="Privacidade">
      <ul className="grid gap-2.5 list-none p-0 m-0">
        {links.map(([href, label, hint]) => (
          <li key={href}>
            <a
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              className={`${ROW_CLASS} justify-between hover:border-lime/40`}
            >
              <span className="min-w-0">
                <strong className="block text-sm">{label}</strong>
                <span className="block text-xs text-muted">{hint}</span>
              </span>
              <span className="text-xs text-faint shrink-0">
                Abre em nova aba
              </span>
            </a>
          </li>
        ))}
        <li>
          <button
            type="button"
            onClick={() => openDialog('consent')}
            className={`${ROW_CLASS} w-full text-left hover:border-lime/40`}
          >
            <span className="min-w-0">
              <strong className="block text-sm">Preferências de cookies</strong>
              <span className="block text-xs text-muted">
                Escolher quais cookies opcionais aceitar.
              </span>
            </span>
          </button>
        </li>
      </ul>
    </Section>
  );
}

/**
 * The account area inside a studio page. It opens over the page and
 * closing it leaves the visitor exactly where they were.
 */
export function AccountHubDialog({
  scope,
  tab = 'favoritos',
}: {
  scope: string;
  tab?: AccountHubTab;
}) {
  const profile = useAppStore((s) => s.profile());
  const closeDialog = useAppStore((s) => s.closeDialog);
  const [active, setActive] = useState<AccountHubTab>(
    TABS.some(([id]) => id === tab) ? tab : 'favoritos'
  );
  const studioName =
    DISTRIBUTORS.find((distributor) => distributor.slug === scope)?.name ||
    'este estúdio';
  if (!profile) return null;

  return (
    <div>
      <div className="flex items-center gap-3 pr-10 mb-4">
        <Avatar />
        <div className="min-w-0">
          <h2 className="text-[26px] leading-[1.1] tracking-tight m-0 break-words">
            {profile.name.split(' ')[0]}
          </h2>
          <p className="text-xs text-muted m-0">Sua conta em {studioName}</p>
        </div>
      </div>
      <div
        role="tablist"
        aria-label="Sua conta"
        className="flex gap-1.5 overflow-x-auto no-scrollbar mb-5 -mx-1 px-1"
      >
        {TABS.map(([id, label]) => (
          <button
            key={id}
            type="button"
            role="tab"
            id={`account-tab-${id}`}
            aria-selected={active === id}
            aria-controls={`account-panel-${id}`}
            onClick={() => setActive(id)}
            className="shrink-0 min-h-10 px-3.5 rounded-button border border-line text-[13px] font-semibold text-muted aria-selected:bg-lime aria-selected:text-on-lime aria-selected:border-lime press"
          >
            {label}
          </button>
        ))}
      </div>
      <div
        role="tabpanel"
        id={`account-panel-${active}`}
        aria-labelledby={`account-tab-${active}`}
      >
        {active === 'favoritos' && (
          <>
            <SavedMoviesList scope={scope} studioName={studioName} />
            <FavoriteCinemasList scope={scope} studioName={studioName} />
          </>
        )}
        {active === 'dados' && <DataTab studioName={studioName} />}
        {active === 'privacidade' && <PrivacyTab />}
      </div>
      <div className="mt-6">
        <Button onClick={() => closeDialog()}>Voltar para {studioName}</Button>
      </div>
    </div>
  );
}
