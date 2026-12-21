'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/shared/store';
import { NAV, pathFor } from '../lib';
import { activeRootFromPath, scopeFromPath } from '@/shared/lib/route';
import { locationLabel } from '@/shared/lib/location';
import { useAccountAction, Avatar } from '@/features/account';
import { DISTRIBUTORS, studioLogo } from '@/entities/distributor';
import { Icon } from '@/shared/ui';
import Image from 'next/image';

const SCROLLED_THRESHOLD_PX = 4;

/**
 * Left side of the header inside a studio page: the studio's authorized
 * logo (or its name in text) linking to the studio home, and the Grozze
 * signature.
 */
function HubBrand({ slug, name }: { slug: string; name?: string }) {
  const logo = studioLogo(slug);
  return (
    <div className="flex flex-col justify-center min-w-0 leading-tight">
      <Link
        href={`/distribuidora/${encodeURIComponent(slug)}`}
        className="font-display text-[22px] max-sm:text-[19px] font-extrabold tracking-tight truncate hover:text-lime transition-colors"
        aria-label={`${name || 'Distribuidora'}, início`}
      >
        {logo ? (
          <span className="flex items-center gap-2.5">
            <Image
              src={logo.src}
              alt={logo.showName ? '' : name || ''}
              width={logo.width}
              height={logo.height}
              unoptimized
              className="h-8 max-w-[150px] w-auto object-contain brightness-0 invert"
            />
            {logo.showName && <span>{name || 'Distribuidora'}</span>}
          </span>
        ) : (
          name || 'Distribuidora'
        )}
      </Link>
      <span className="text-[10px] text-muted flex items-center gap-2 mt-0.5">
        Com tecnologia{' '}
        <Image src="/logo.png" alt="Grozze" width={63} height={18} />
      </span>
    </div>
  );
}

/** Left side of the header on the main site: logo + primary navigation. */
function SiteBrandAndNav({ activeRoot }: { activeRoot: string }) {
  return (
    <>
      <Link
        className="shrink-0 leading-none"
        href="/"
        aria-label="Grozze, início"
      >
        <Image
          src="/logo.png"
          alt="grozze."
          width={156}
          height={43}
          preload
          className="w-[156px] max-sm:w-[130px] h-auto"
        />
      </Link>
      <nav
        className="hidden md:flex items-center gap-6"
        aria-label="Navegação principal"
      >
        {NAV.map(([root, label]) => (
          <Link
            key={root}
            href={pathFor(root)}
            aria-current={activeRoot === root ? 'page' : undefined}
            className="text-[15px] font-semibold text-[#b9c2bb] py-3.5 whitespace-nowrap relative aria-[current=page]:text-lime hover:text-lime transition-colors"
          >
            {label}
          </Link>
        ))}
      </nav>
    </>
  );
}

export function Header() {
  const pathname = usePathname();
  const scope = scopeFromPath(pathname);
  const activeRoot = activeRootFromPath(pathname);
  const logged = useAppStore((s) => s.logged());
  const profile = useAppStore((s) => s.profile());
  const location = useAppStore((s) => s.location);
  const openDialog = useAppStore((s) => s.openDialog);
  const accountAction = useAccountAction();
  const hasHero = useAppStore((s) => s.hasHero);
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > SCROLLED_THRESHOLD_PX);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    document.body.classList.toggle('is-hub', !!scope);
  }, [scope]);

  const hubDistributor = scope
    ? DISTRIBUTORS.find((distributor) => distributor.slug === scope)
    : null;
  // Transparent over a hero image until the page scrolls
  const isSolid = scrolled || !hasHero;

  return (
    <header
      id="site-header"
      className={`fixed top-0 left-0 right-0 z-50 h-[84px] max-sm:h-[76px] border-b backdrop-blur-2xl transition-colors ${
        isSolid
          ? 'bg-bg/[0.93] border-line'
          : 'bg-gradient-to-b from-bg/[0.68] to-transparent border-transparent backdrop-blur-none'
      }`}
    >
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto h-full flex items-center gap-7 max-sm:gap-2.5">
        {scope ? (
          <HubBrand slug={scope} name={hubDistributor?.name} />
        ) : (
          <SiteBrandAndNav activeRoot={activeRoot} />
        )}
        <div className="ml-auto flex items-center gap-2 max-sm:gap-1">
          <button
            type="button"
            onClick={() => openDialog('location')}
            aria-label="Definir localização"
            className="tool min-w-11 h-11 border border-line bg-surface/45 rounded-full inline-flex items-center justify-center px-3.5 gap-2 text-[13px] hover:border-lime/40 press max-sm:w-11 max-sm:border-transparent max-sm:px-0"
          >
            <span className="w-2 h-2 rounded-full bg-lime shadow-[0_0_0_4px_var(--color-lime-soft)] max-sm:hidden" />
            <Icon name="pin" className="max-sm:w-5 max-sm:h-5" />
            <span className="max-[1160px]:hidden max-sm:hidden">
              {locationLabel(location) || 'Escolher cidade'}
            </span>
          </button>
          {!scope && (
            <button
              type="button"
              onClick={() => openDialog('search')}
              aria-label="Buscar"
              className="tool min-w-11 h-11 border border-line bg-surface/45 rounded-full inline-flex items-center justify-center hover:border-lime/40 press max-sm:hidden"
            >
              <Icon name="search" />
            </button>
          )}
          <button
            type="button"
            onClick={accountAction}
            aria-label={logged ? `Abrir conta de ${profile!.name}` : 'Entrar'}
            className="tool h-11 border border-line bg-surface/45 rounded-full inline-flex items-center px-3.5 gap-2 text-[13px] hover:border-lime/40 press max-sm:w-11 max-sm:justify-center max-sm:px-0 max-sm:border-0 max-sm:bg-transparent"
          >
            <Avatar />
            <span className="max-[1160px]:hidden max-sm:hidden">
              {logged ? profile!.name.split(' ')[0] : 'Entrar'}
            </span>
          </button>
          {!scope && (
            <button
              type="button"
              onClick={() => openDialog('menu')}
              aria-label="Abrir menu"
              aria-expanded="false"
              className="tool min-w-11 h-11 border border-line bg-surface/45 rounded-full hidden max-md:inline-flex items-center justify-center hover:border-lime/40 press"
            >
              <Icon name="menu" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
