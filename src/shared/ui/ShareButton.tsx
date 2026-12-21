'use client';

import { track, type AnalyticsParams } from '@/shared/lib/analytics';
import { useAppStore } from '@/shared/store';
import { Icon } from './Icon';

/**
 * Shares the current page: the phone's share sheet where there is one,
 * otherwise copies the link. Sends `share` with how it was shared and what
 * (`content_type`, `item_id` and any extra `params`).
 */
export function ShareButton({
  title,
  text,
  contentType,
  itemId,
  params,
  className = '',
}: {
  title: string;
  text?: string;
  contentType: 'movie' | 'cinema' | 'article';
  itemId: string;
  params?: AnalyticsParams;
  className?: string;
}) {
  const toast = useAppStore((s) => s.toast);

  const share = async () => {
    const url = window.location.href.split('#')[0];
    const sent = (method: string) =>
      track('share', {
        method,
        content_type: contentType,
        item_id: itemId,
        ...params,
      });
    if (navigator.share) {
      try {
        await navigator.share({ title, text, url });
        sent('native');
      } catch {
        // Closed the share sheet without sharing: nothing to report
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      toast('Link copiado.');
      sent('copy_link');
    } catch {
      toast('Não foi possível copiar o link.');
    }
  };

  return (
    <button
      type="button"
      className={`min-h-[46px] px-5 py-2.5 rounded-button border border-line bg-white/[0.035] inline-flex items-center gap-2 text-sm font-semibold hover:bg-lime-soft hover:border-lime/40 press ${className}`}
      onClick={share}
    >
      <Icon name="share" /> Compartilhar
    </button>
  );
}
