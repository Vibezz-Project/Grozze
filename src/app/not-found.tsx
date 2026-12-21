import type { Metadata } from 'next';
import { ClientOnly, NotFound } from '@/shared/ui';

// No canonical: a 404 is no page of its own. `noindex` overrides the
// layout's `index, follow` (Next adds its own `noindex` tag too).
export const metadata: Metadata = {
  title: 'Página não encontrada',
  description:
    'O endereço que você abriu não existe ou foi removido da Grozze.',
  robots: { index: false, follow: true, googleBot: { index: false } },
};

export default function NotFoundPage() {
  return (
    <ClientOnly>
      <NotFound />
    </ClientOnly>
  );
}
