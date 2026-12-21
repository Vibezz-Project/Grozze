import type { Metadata } from 'next';
import { pageMetadata } from '@/shared/lib/seo';
import { CatalogGate } from '@/entities/catalog';
import { ClientOnly } from '@/shared/ui';
import { CalendarApp } from '@/features/movies';

export const metadata: Metadata = pageMetadata({
  title: 'Calendário de estreias',
  path: '/calendario',
  keywords: [
    'calendário de estreias',
    'datas de lançamento',
    'estreias da semana',
  ],
  description:
    'Quadro de lançamentos: as estreias nos cinemas semana a semana, por distribuidora.',
});

export default function Page() {
  return (
    <ClientOnly>
      <CatalogGate>
        <CalendarApp />
      </CatalogGate>
    </ClientOnly>
  );
}
