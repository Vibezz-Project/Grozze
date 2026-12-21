'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import {
  type AnalyticsEvent,
  type AnalyticsItem,
  type AnalyticsParams,
  track,
} from '@/shared/lib/analytics';

/*
 * Site-wide measurement from markup, so components only describe what they
 * show (see docs/datalayer.md, "Atributos"):
 *
 * - `data-list-id` / `data-list-name` on a list, `data-item-*` on its cards:
 *   `view_item_list` when the list is on screen, `select_item` on a card link
 * - `data-filter-group` around toggle buttons (`aria-pressed`) and selects:
 *   `filter_select`
 * - `data-track-search` on a text field: `search` once typing stops
 * - `data-track="event"` + `data-track-*` on anything clickable
 * - links: outbound, phone and e-mail clicks; menu, header and footer clicks
 * - how far each page is scrolled (`scroll_depth`)
 */

/** Most items sent per list view (what fits a screen or two). */
const MAX_LIST_ITEMS = 20;
const SEARCH_DELAY = 1000;
const SCROLL_MARKS = [25, 50, 75, 90];
/** Milliseconds after a navigation before scrolling counts. */
const SCROLL_GRACE = 1000;

/** `trackFilterType` → `filter_type` */
const snake = (key: string) =>
  key.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`);

/** `data-track-*` attributes of an element as event params. */
function trackParams(element: HTMLElement): AnalyticsParams {
  const params: AnalyticsParams = {};
  for (const [key, value] of Object.entries(element.dataset)) {
    if (key.startsWith('track') && key !== 'track' && key !== 'trackSearch')
      params[snake(key.slice(5).replace(/^./, (c) => c.toLowerCase()))] = value;
  }
  return params;
}

const text = (element: Element | null, max = 100) =>
  (element?.textContent || '').replace(/\s+/g, ' ').trim().slice(0, max);

/** The cards of a list, in order (not those of a list inside it). */
function listCards(list: HTMLElement): HTMLElement[] {
  return [...list.querySelectorAll<HTMLElement>('[data-item-id]')].filter(
    (card) => card.closest('[data-list-id]') === list
  );
}

function listInfo(list: HTMLElement) {
  return {
    item_list_id: list.dataset.listId || '',
    item_list_name: list.dataset.listName || list.dataset.listId || '',
  };
}

/** A card's `data-item-*` as a GA4 item. */
function cardItem(card: HTMLElement, index: number, list: HTMLElement) {
  const data = card.dataset;
  return {
    item_id: data.itemId || '',
    item_name: data.itemName || text(card, 80),
    item_category: data.itemCategory || undefined,
    item_category2: data.itemType || undefined,
    item_brand: data.itemBrand || undefined,
    ...listInfo(list),
    index,
  } satisfies AnalyticsItem;
}

/** Where on the page a link is, for navigation clicks. */
function navArea(link: HTMLElement): string | null {
  const marked = link.closest<HTMLElement>('[data-nav-area]');
  if (marked) return marked.dataset.navArea || null;
  if (link.closest('header')) return 'header';
  if (link.closest('footer')) return 'footer';
  const nav = link.closest('nav');
  if (nav) return nav.getAttribute('aria-label') || 'nav';
  return null;
}

function onClick(event: MouseEvent) {
  const target = event.target as HTMLElement | null;
  if (!target?.closest) return;

  // 1. Explicit `data-track`
  const tracked = target.closest<HTMLElement>('[data-track]');
  if (tracked?.dataset.track)
    track(tracked.dataset.track as AnalyticsEvent, trackParams(tracked));

  // 2. Toggle filters (read before React flips `aria-pressed`)
  const toggle = target.closest<HTMLElement>('button[aria-pressed]');
  const group = toggle?.closest<HTMLElement>('[data-filter-group]');
  if (toggle && group && !toggle.hasAttribute('disabled'))
    track('filter_select', {
      filter_type: group.dataset.filterGroup,
      filter_value: toggle.dataset.filterValue || text(toggle),
      filter_state:
        toggle.getAttribute('aria-pressed') === 'true' ? 'off' : 'on',
    });

  const link = target.closest<HTMLAnchorElement>('a[href]');
  if (!link) return;

  // 3. A card of a list (its link, not its heart or other buttons)
  const card = link.closest<HTMLElement>('[data-item-id]');
  const list = card?.closest<HTMLElement>('[data-list-id]');
  if (card && list) {
    const index = listCards(list).indexOf(card);
    const item = cardItem(card, index, list);
    track(
      'select_item',
      {
        ...listInfo(list),
        item_id: item.item_id,
        item_name: item.item_name,
        content_type: item.item_category2,
        index,
      },
      { ...listInfo(list), items: [item] }
    );
  }

  // 4. Phone, e-mail and other sites
  const href = link.getAttribute('href') || '';
  const linkText = text(link) || link.getAttribute('aria-label') || '';
  if (href.startsWith('tel:') || href.startsWith('mailto:')) {
    track('contact_click', {
      method: href.startsWith('tel:') ? 'phone' : 'email',
      link_text: linkText,
      ...trackParams(link),
    });
    return;
  }
  let url: URL;
  try {
    url = new URL(link.href, window.location.href);
  } catch {
    return;
  }
  if (url.origin !== window.location.origin) {
    if (/^https?:$/.test(url.protocol))
      track('click_outbound', {
        link_url: url.href.slice(0, 300),
        link_domain: url.hostname,
        link_text: linkText,
        link_area: navArea(link) || undefined,
        ...trackParams(link),
      });
    return;
  }

  // 5. Menu, header, footer and bottom bar
  const area = navArea(link);
  if (area && !card)
    track('nav_click', {
      nav_area: area,
      link_text: linkText,
      link_url: url.pathname,
    });
}

function onChange(event: Event) {
  const select = event.target as HTMLSelectElement | null;
  if (select?.tagName !== 'SELECT') return;
  const group = select.closest<HTMLElement>('[data-filter-group]');
  if (!group) return;
  track('filter_select', {
    filter_type: select.dataset.filterType || group.dataset.filterGroup,
    filter_value: text(select.selectedOptions[0]) || select.value,
    filter_state: 'on',
  });
}

/** `search` from page fields, once the visitor stops typing. */
function searchTracker() {
  const timers = new WeakMap<HTMLElement, number>();
  return (event: Event) => {
    const input = event.target as HTMLInputElement | null;
    const scope = input?.dataset?.trackSearch;
    if (!input || !scope) return;
    window.clearTimeout(timers.get(input));
    timers.set(
      input,
      window.setTimeout(() => {
        const term = input.value.trim();
        if (term.length < 2) return;
        track('search', {
          search_term: term.slice(0, 100),
          search_scope: scope,
        });
      }, SEARCH_DELAY)
    );
  };
}

/**
 * `view_item_list` for every `[data-list-id]` once it's well on screen,
 * and again when its cards change while on screen (filters, more loaded).
 */
function listViewTracker() {
  const sent = new WeakMap<HTMLElement, string>();
  const visible = new Set<HTMLElement>();

  const send = (list: HTMLElement) => {
    if (list.dataset.listView === 'off') return;
    const cards = listCards(list);
    const signature = cards.map((card) => card.dataset.itemId).join(',');
    if (!cards.length || sent.get(list) === signature) return;
    sent.set(list, signature);
    const items = cards
      .slice(0, MAX_LIST_ITEMS)
      .map((card, index) => cardItem(card, index, list));
    track(
      'view_item_list',
      { ...listInfo(list), item_count: cards.length },
      { ...listInfo(list), items }
    );
  };

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const list = entry.target as HTMLElement;
        // Half of it on screen, or (a long grid) 40% of the screen filled by it
        const seen =
          entry.isIntersecting &&
          (entry.intersectionRatio >= 0.5 ||
            entry.intersectionRect.height >= window.innerHeight * 0.4);
        if (seen) {
          visible.add(list);
          send(list);
        } else {
          visible.delete(list);
        }
      }
    },
    { threshold: [0, 0.25, 0.5, 0.75] }
  );

  const observed = new WeakSet<Element>();
  let pending = 0;
  const scan = () => {
    pending = 0;
    document.querySelectorAll('[data-list-id]').forEach((list) => {
      if (observed.has(list)) return;
      observed.add(list);
      io.observe(list);
    });
    for (const list of visible) {
      if (list.isConnected) send(list);
      else visible.delete(list);
    }
  };
  // Lists come and go with the page and their cards with filters: rescan
  // after DOM changes settle
  const mo = new MutationObserver(() => {
    window.clearTimeout(pending);
    pending = window.setTimeout(scan, 600);
  });
  mo.observe(document.body, { childList: true, subtree: true });
  scan();
  return () => {
    window.clearTimeout(pending);
    mo.disconnect();
    io.disconnect();
  };
}

/** `scroll_depth` at 25/50/75/90% of each page (pages taller than the screen). */
function useScrollDepth(pathname: string) {
  useEffect(() => {
    const reached = new Set<number>();
    let frame = 0;
    // The navigation itself scrolls (back to the top, over the old page's
    // height): only the visitor's own scrolling counts, after the page_view
    const startsAt = Date.now() + SCROLL_GRACE;
    const check = () => {
      frame = 0;
      if (Date.now() < startsAt) return;
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable < window.innerHeight * 0.5) return;
      const percent =
        ((window.scrollY + window.innerHeight) / doc.scrollHeight) * 100;
      for (const mark of SCROLL_MARKS)
        if (percent >= mark && !reached.has(mark)) {
          reached.add(mark);
          track('scroll_depth', { percent_scrolled: mark });
        }
    };
    const onScroll = () => {
      frame ||= window.requestAnimationFrame(check);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.cancelAnimationFrame(frame);
    };
  }, [pathname]);
}

/** Listens once for the whole site. Renders nothing. */
export function InteractionTracker() {
  const pathname = usePathname();
  useScrollDepth(pathname);
  useEffect(() => {
    const onInput = searchTracker();
    document.addEventListener('click', onClick, true);
    document.addEventListener('change', onChange, true);
    document.addEventListener('input', onInput, true);
    const stopLists = listViewTracker();
    return () => {
      document.removeEventListener('click', onClick, true);
      document.removeEventListener('change', onChange, true);
      document.removeEventListener('input', onInput, true);
      stopLists();
    };
  }, []);
  return null;
}
