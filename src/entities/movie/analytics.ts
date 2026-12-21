import type { AnalyticsItem } from '@/shared/lib/analytics';
import type { Movie } from './types';

/** A movie as a GA4 ecommerce item (lists, banners). */
export function movieItem(
  m: Movie,
  extra: Partial<AnalyticsItem> = {}
): AnalyticsItem {
  return {
    item_id: m.id,
    item_name: m.t,
    item_category: m.genre?.split(/\s*,\s*/)[0] || undefined,
    item_category2: 'movie',
    item_brand: m.distLabel || undefined,
    ...extra,
  };
}
