'use client';

import { Button } from '@/shared/ui';

/**
 * A page that couldn't be built on the server (usually the catalog being
 * down). The response is a 500, so search engines come back later instead
 * of dropping the page, and nothing is cached.
 */
export default function ErrorPage({ retry }: { retry: () => void }) {
  return (
    <div className="page pt-[120px] pb-13 min-h-[65vh]">
      <div
        role="alert"
        className="w-[min(1220px,calc(100%-56px))] max-sm:w-[calc(100%-32px)] mx-auto border border-line rounded-app p-6 bg-surface text-muted"
      >
        <h1 className="text-app-text text-[23px] tracking-tight m-0 mb-2">
          Não foi possível carregar esta página
        </h1>
        <p className="mb-4">
          O catálogo não respondeu agora. Tente novamente em instantes.
        </p>
        <Button onClick={() => retry()}>Tentar novamente</Button>
      </div>
    </div>
  );
}
