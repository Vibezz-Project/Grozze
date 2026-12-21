'use client';

import Link from 'next/link';
import { useAppStore, useIsSaved } from '@/shared/store';
import { allCinemas, hasLocation } from '@/entities/cinema';
import { useHomeBannersQuery } from '@/entities/banner';
import {
  movie,
  type Movie,
  useCityProgram,
  useTopWeek,
} from '@/entities/movie';
import { dateLabel } from '@/shared/lib/date';
import { useAccountAction } from '@/features/account';
import { MovieSection, NearbyCitiesCta } from '@/features/movies';
import { NewsSection, useNewsListQuery } from '@/features/news';
import { Button, Icon, TextLink } from '@/shared/ui';
import { homeSections } from '../lib';
import { HomeHero } from './HomeHero';

export function HomeApp() {
  const content = useAppStore((s) => s.content);
  const logged = useAppStore((s) => s.logged());
  const latestNews = useNewsListQuery(1, 3).data?.items ?? [];
  const cinemaSaved = useIsSaved('cinema');
  const openDialog = useAppStore((s) => s.openDialog);
  const accountAction = useAccountAction();
  const banners = useHomeBannersQuery();
  const cityProgram = useCityProgram();
  const located = useAppStore((s) => hasLocation(s.location));
  const topWeek = useTopWeek();

  // One movie per section (see `homeSections` for the rules), only the
  // ones playing in the user's city once its program is in
  const sections = homeSections(
    content,
    cityProgram.movieIds,
    topWeek.data?.movies
  );
  // "26 nov a 2 dez" (the ranking's week)
  const week =
    topWeek.data?.start && topWeek.data.end
      ? `${dateLabel(topWeek.data.start)} a ${dateLabel(topWeek.data.end)}`
      : '';
  // Admin-picked slides (skipping movies no longer in the catalog); none = the rules' pick
  const pickedBanners = (banners.data?.movieIds ?? [])
    .map((id) => movie(id, content))
    .filter((m): m is Movie => !!m);
  const heroList =
    banners.isPending || (!pickedBanners.length && cityProgram.loading)
      ? []
      : pickedBanners.length
        ? pickedBanners
        : sections.hero;
  const favoriteCinemas = allCinemas().filter((theater) =>
    cinemaSaved(theater.id)
  );
  return (
    <>
      <HomeHero list={heroList} />

      <section className="pt-6 pb-2 max-sm:py-6">
        <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto">
          <button
            type="button"
            onClick={() => openDialog('now')}
            className="w-full border border-lime/32 rounded-app px-5.5 py-4.5 flex items-center gap-4.5 bg-gradient-to-r from-lime-soft to-[rgba(200,255,57,.015)] text-left max-sm:p-4 max-sm:rounded-2xl"
          >
            <span className="bg-lime text-[#081004] w-[42px] h-[42px] rounded-full grid place-items-center shrink-0">
              <Icon name="clock" />
            </span>
            <span>
              <strong className="text-[22px] leading-[1.2] block -tracking-[0.03em] max-sm:text-lg">
                Começando agora
              </strong>
              <small className="block text-[13px] text-muted mt-1 max-sm:text-xs">
                Encontre sua sessão na próxima hora.
              </small>
            </span>
            <span className="ml-auto text-lime text-sm whitespace-nowrap flex items-center gap-1.5 max-sm:hidden">
              Ver sessões <Icon name="arrow" className="w-4 h-4" />
            </span>
          </button>
        </div>
      </section>

      {logged && favoriteCinemas.length > 0 && (
        <section className="py-8 max-sm:py-6" id="homeFavorites">
          <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto">
            <div className="flex items-end justify-between gap-6 mb-4.5">
              <div>
                <p className="text-[11px] tracking-[0.17em] uppercase font-extrabold text-lime mb-2">
                  Seus lugares
                </p>
                <h2 className="text-[32px] tracking-tight m-0">
                  Cinemas favoritos
                </h2>
              </div>
              <Link
                className="text-[13px] inline-flex items-center gap-1.5 text-[#dce3dc] hover:text-lime transition-colors"
                href="/cinemas"
              >
                Gerenciar <Icon name="arrow" className="w-4 h-4" />
              </Link>
            </div>
            <div
              className="grid grid-cols-3 max-sm:flex max-sm:overflow-auto max-sm:no-scrollbar gap-3.5"
              data-list-id="home_favorite_cinemas"
              data-list-name="Cinemas favoritos"
            >
              {favoriteCinemas.map((theater) => (
                <Link
                  key={theater.id}
                  href={`/cinema/${theater.id}`}
                  data-item-id={theater.id}
                  data-item-name={theater.name}
                  data-item-type="cinema"
                  data-item-category={theater.network || undefined}
                  data-item-brand={theater.city || undefined}
                  className="border border-line rounded-2xl bg-surface p-4.5 min-w-0 max-sm:shrink-0 max-sm:w-[235px]"
                >
                  <strong className="block">{theater.name}</strong>
                  <small className="block text-muted text-xs mt-1.5">
                    {[theater.network, theater.city]
                      .filter(Boolean)
                      .join(' · ')}
                  </small>
                </Link>
              ))}
            </div>
          </div>
        </section>
      )}

      <MovieSection
        title="Perto de você"
        eyebrow="Nos cinemas"
        list={sections.nearby}
        morePath="/filmes"
        id="nearby"
        loading={cityProgram.loading}
        // No city asked on arrival: the list is nationwide until one is picked
        note={
          located ? undefined : (
            <TextLink onClick={() => openDialog('location')}>
              Escolha sua cidade para ver o que passa perto
            </TextLink>
          )
        }
      />
      <MovieSection
        title="Pré-venda"
        eyebrow="Venda antecipada"
        list={sections.presale}
        morePath="/filmes?status=presale"
        id="presale"
      />
      {/* The box-office ranking; without one, honest about the fallback */}
      <MovieSection
        title={sections.top10Ranked ? 'Top 10 da semana' : 'Estreias recentes'}
        eyebrow={
          sections.top10Ranked
            ? `Mais vistos em ${topWeek.data?.city || topWeek.place.city}`
            : 'Nos cinemas'
        }
        note={
          sections.top10Ranked
            ? `Por público nas bilheterias${week ? `, de ${week}` : ''}.`
            : undefined
        }
        list={sections.top10}
        rank={sections.top10Ranked}
        id="top10"
        // The ranking is already the city's: it doesn't wait for the city program
        loading={
          topWeek.loading || (!sections.top10Ranked && cityProgram.loading)
        }
      />
      <MovieSection
        title="Ainda dá tempo"
        list={sections.lastChance}
        id="lastchance"
      />
      {cityProgram.few && (
        <section className="py-8 max-sm:py-6">
          <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto">
            <NearbyCitiesCta
              city={cityProgram.city}
              count={cityProgram.count}
            />
          </div>
        </section>
      )}
      <MovieSection
        title="O que vem aí"
        eyebrow="Próximas estreias"
        list={sections.comingSoon}
        morePath="/em-breve"
        id="future"
      />
      <NewsSection items={latestNews} title="Notícias" />

      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto">
        <section className="my-7 mb-10.5 max-sm:my-3.5 max-sm:mb-8 p-7 max-sm:p-5.5 border border-line rounded-[22px] bg-gradient-to-[120deg] from-lime-soft to-transparent flex items-center justify-between gap-6 max-sm:block">
          <div>
            <h2 className="text-[30px] max-sm:text-[26px] -tracking-[0.04em] mb-1.5">
              Sua próxima ida começa aqui.
            </h2>
            <p className="m-0 text-muted text-sm max-sm:mb-4.5">
              Guarde filmes e cinemas para encontrar depois.
            </p>
          </div>
          <Button primary onClick={accountAction}>
            {logged ? 'Minha Grozze' : 'Criar minha conta'}{' '}
            <Icon name="arrow" className="w-4 h-4" />
          </Button>
        </section>
      </div>
    </>
  );
}
