import Link from 'next/link';
import { grozzeHomeBanners } from '@/entities/banner';
import { heroBanner, movie, movieHref, type Movie } from '@/entities/movie';
import { homeSections } from '@/features/home';
import { MovieMeta } from '@/features/movies';
import { HeroBackdrop, Icon } from '@/shared/ui';
import { loadMovies } from '../lib';
import { PreviewCard } from './PreviewCard';

/** The first slide of the home carousel. */
function Hero({ m }: { m: Movie }) {
  const href = movieHref(m.id);
  return (
    <section className="hero home-hero relative isolate bg-hero overflow-hidden">
      <HeroBackdrop
        src={heroBanner(m)}
        fallbackColor={m.colors?.[0]}
        priority
      />
      <div
        className="absolute inset-0 -z-10"
        style={{
          background:
            'linear-gradient(90deg, rgba(5,8,7,.94), rgba(5,8,7,.68) 43%, rgba(5,8,7,.12) 80%), linear-gradient(0deg, var(--color-bg) 1%, transparent 66%)',
        }}
      />
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto min-h-[clamp(440px,calc(100svh-320px),650px)] max-sm:min-h-[500px] flex items-end pt-[112px] max-sm:pt-[200px] max-sm:justify-center pb-[78px] max-sm:pb-[58px]">
        <div className="w-[720px] max-w-full min-w-0 max-sm:text-center">
          <h1 className="text-[62px] [@media(min-width:700px)_and_(max-height:820px)]:text-[48px] max-sm:text-[clamp(29px,8.5vw,39px)] font-extrabold leading-[1.04] -tracking-[0.052em] my-2.5 mb-4.5 text-balance">
            <Link href={href}>{m.t}</Link>
          </h1>
          <MovieMeta m={m} />
          <p className="text-[#cbd5cd] text-base leading-relaxed max-w-[670px] mb-5 line-clamp-2 max-sm:hidden">
            {m.syn}
          </p>
          <div className="flex mt-5.5 max-sm:mt-4 max-sm:justify-center">
            <Link
              className="min-h-[46px] max-sm:min-h-[43px] px-5 py-2.5 rounded-full bg-lime text-on-lime font-extrabold inline-flex items-center gap-2 text-sm"
              href={`${href}?focus=sessoes`}
            >
              <Icon name="ticket" /> Compre agora
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function Section({ title, list }: { title: string; list: Movie[] }) {
  if (!list.length) return null;
  return (
    <section className="py-8 max-sm:py-6">
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto">
        <h2 className="text-[32px] max-sm:text-[26px] tracking-tight leading-[1.15] m-0 mb-4.5">
          {title}
        </h2>
        <div className="flex gap-4 overflow-x-auto no-scrollbar py-[3px] px-0.5 pb-[9px] max-sm:gap-3">
          {list.map((m) => (
            <div key={m.id} className="shrink-0 w-[178px] max-sm:w-[148px]">
              <PreviewCard m={m} />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

/**
 * The home before the visitor's city is known: the same sections, with the
 * national catalog (so nothing here claims to be "perto de você").
 */
export async function homePreview() {
  const [catalog, banners] = await Promise.all([
    loadMovies(),
    grozzeHomeBanners.get().catch(() => null),
  ]);
  if (!catalog) return null;
  const sections = homeSections(catalog.content);
  const picked = (banners?.movieIds ?? [])
    .map((id) => movie(id, catalog.content))
    .find((m) => !!m);
  const lead = picked ?? sections.hero[0];
  return (
    <>
      {lead && <Hero m={lead} />}
      {/* Where "Começando agora" goes */}
      <div aria-hidden className="h-[118px] max-sm:h-[124px]" />
      <Section title="Nos cinemas" list={sections.nearby} />
      <Section title="Pré-venda" list={sections.presale} />
      <Section title="Estreias recentes" list={sections.top10} />
      <Section title="Ainda dá tempo" list={sections.lastChance} />
      <Section title="O que vem aí" list={sections.comingSoon} />
    </>
  );
}
