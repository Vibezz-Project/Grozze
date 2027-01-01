'use client';

import { useQuery } from '@tanstack/react-query';
import { SESSIONS_API_URL } from '@/shared/api';

/** "15:57" (São Paulo) of the last update of the sessions files; '' unknown. */
async function lastUpdate(): Promise<string> {
  const res = await fetch(`${SESSIONS_API_URL}/filmes.json`);
  const modified = res.headers.get('last-modified');
  if (!res.ok || !modified) return '';
  return new Date(modified).toLocaleString('pt-BR', {
    timeZone: 'America/Sao_Paulo',
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/** Marks the test copy, so nobody takes it for the live site. */
export function PreviewBadge() {
  const { data } = useQuery({
    queryKey: ['preview-last-update'],
    queryFn: lastUpdate,
    staleTime: 5 * 60_000,
  });
  return (
    <div className="fixed left-3 bottom-3 max-sm:bottom-[calc(76px+env(safe-area-inset-bottom))] z-[65] pointer-events-none rounded-full bg-lime text-on-lime text-[11px] font-bold px-3 py-1.5 shadow-lg">
      Cópia de teste{data ? ` · sessões de ${data}` : ''}
    </div>
  );
}
