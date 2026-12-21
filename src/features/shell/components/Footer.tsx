'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useAppStore } from '@/shared/store';
import { scopeFromPath } from '@/shared/lib/route';
import { NEWS_ENABLED } from '@/shared/lib/features';
import { DISTRIBUTORS } from '@/entities/distributor';
import Image from 'next/image';

/** [path segment, label] */
type FooterLink = [string, string];

/** [group heading, links] */
type FooterGroup = [string, FooterLink[]];

const GROUPS: FooterGroup[] = [
  [
    'Descobrir',
    [
      ['filmes', 'Filmes'],
      ['cinemas', 'Cinemas'],
      ['em-breve', 'Em breve'],
      ...(NEWS_ENABLED ? [['noticias', 'Notícias'] as FooterLink] : []),
    ],
  ],
  [
    'Grozze',
    [
      ['sobre', 'Sobre'],
      ['faq', 'Perguntas frequentes'],
      ['contato', 'Contato'],
      ['privacidade', 'Privacidade'],
      ['termos', 'Termos de uso'],
    ],
  ],
  [
    'Sua conta',
    [
      ['minha-grozze', 'Minha Grozze'],
      ['minha-grozze/salvos', 'Filmes salvos'],
      ['minha-grozze/cinemas', 'Cinemas favoritos'],
      ['minha-grozze/preferencias', 'Preferências'],
      ['newsletter', 'Newsletter'],
    ],
  ],
];

/**
 * Footer of a studio page: the Grozze signature and the legal links, open
 * to everyone (no login needed for policies and terms).
 */
function HubFooter({
  distributorName,
  onOpenConsent,
}: {
  distributorName?: string;
  onOpenConsent: () => void;
}) {
  const linkClass = 'text-faint hover:text-lime py-2 max-sm:py-3';
  return (
    <footer
      id="site-footer"
      className="py-5.5 text-faint text-xs border-t border-line pb-[calc(22px+env(safe-area-inset-bottom))]"
    >
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-1 max-sm:flex-col max-sm:items-start">
        <span className="flex items-center gap-2">
          {distributorName ? `${distributorName} · ` : ''}Com tecnologia
          <Image src="/logo.png" alt="Grozze" width={63} height={18} />
        </span>
        <nav
          className="flex flex-wrap gap-x-5 max-sm:gap-x-4"
          aria-label="Privacidade e termos"
        >
          <Link className={linkClass} href="/privacidade">
            Política de Privacidade
          </Link>
          <Link className={linkClass} href="/termos">
            Termos de uso
          </Link>
          <button type="button" className={linkClass} onClick={onOpenConsent}>
            Preferências de cookies
          </button>
        </nav>
      </div>
    </footer>
  );
}

function FooterLinkGroup({ group: [heading, links] }: { group: FooterGroup }) {
  return (
    <div>
      <strong className="block text-[11px] uppercase tracking-[0.12em] text-[#c9d5cb] mb-3.5">
        {heading}
      </strong>
      {links.map(([path, label]) => (
        <Link
          key={path}
          href={`/${path}`}
          className="block py-1 max-sm:py-3 text-[13px] text-muted hover:text-lime transition-colors"
        >
          {label}
        </Link>
      ))}
    </div>
  );
}

export function Footer() {
  const pathname = usePathname();
  const scope = scopeFromPath(pathname);
  const openDialog = useAppStore((s) => s.openDialog);
  const openConsent = () => openDialog('consent');

  if (scope) {
    const hubDistributor = DISTRIBUTORS.find(
      (distributor) => distributor.slug === scope
    );
    return (
      <HubFooter
        distributorName={hubDistributor?.name}
        onOpenConsent={openConsent}
      />
    );
  }

  return (
    <footer
      id="site-footer"
      className="border-t border-line pt-9 pb-5 bg-[#070b08] pb-[calc(85px+env(safe-area-inset-bottom))] sm:pb-5"
    >
      <div className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto">
        <div className="grid grid-cols-[1.3fr_1fr_1fr_1fr] max-md:grid-cols-[1.1fr_1fr_1fr] max-sm:grid-cols-2 gap-9 max-md:gap-6 max-sm:gap-5">
          <div className="max-sm:hidden">
            <Link href="/">
              <Image src="/logo.png" alt="grozze." width={140} height={39} />
            </Link>
            <p className="text-[13px] leading-relaxed text-muted max-w-[230px] mt-3">
              Filmes, cinemas e sessões para decidir mais rápido.
            </p>
          </div>
          {GROUPS.map((group) => (
            <FooterLinkGroup key={group[0]} group={group} />
          ))}
        </div>
        <div className="flex justify-between gap-4 border-t border-line pt-4.5 mt-7 text-faint text-[11px] max-sm:flex-col max-sm:gap-1.5">
          <span>© 2026 Grozze.</span>
          <button
            type="button"
            className="text-faint hover:text-lime max-sm:py-3 max-sm:text-left"
            onClick={openConsent}
          >
            Preferências de cookies
          </button>
        </div>
      </div>
    </footer>
  );
}
