/**
 * Measurement contract of the studio pages (`/distribuidora/[slug]/...`),
 * version 1.0. Each event is one `dataLayer.push({ event, gz })` with the
 * whole context in `gz`: GTM reads `gz` as a version-1 Data Layer Variable
 * (no merge with earlier pushes) and forwards only allowed fields to GA4.
 * See docs/gz/contrato.md.
 *
 * Basic Consent Mode: nothing is pushed (nor queued) while the visitor
 * hasn't accepted the measurement cookies. The app's state (consent, studio,
 * city...) comes in through `setGzSources`, so this module doesn't depend
 * on the store or the catalog.
 */

export const GZ_SCHEMA_VERSION = '1.0';

export type GzEventName =
  /** Entry or change between showcase and film page (GA4: `page_view`). */
  | 'gz_page_view'
  /** The loaded schedule became visible, or a filter change finished. */
  | 'gz_sessions_view'
  /** A showtime click opened its confirmation. */
  | 'gz_showtime_select'
  /** The confirmation's exit button to the exhibitor was used. */
  | 'gz_exhibitor_click'
  /** A creative was at least 50% visible for 1 s / its CTA was used. */
  | 'gz_creative_view'
  | 'gz_creative_click'
  /** The trailer started (player signal) / was only opened (click). */
  | 'gz_trailer_start'
  | 'gz_trailer_open';

export type GzEnvironment = 'qa' | 'prod';
export type GzPageType = 'studio_home' | 'film' | 'news';
export type GzScheduleStatus =
  'available' | 'no_sessions' | 'no_filter_match' | 'error';
export type GzDestinationType = 'session' | 'film' | 'exhibitor_home';

/** Every field of the contract. Absent values are left out of the push. */
export interface GzPayload {
  schema_version: string;
  environment: GzEnvironment;
  studio_id: string;
  page_type: GzPageType;
  film_id?: string;
  /** Catalog id of the city picked for sessions (not GA4's inferred city). */
  market_id?: string;
  cinema_id?: string;
  exhibitor_id?: string;
  /** Catalog id of the cinema session. */
  showtime_id?: string;
  /** YYYY-MM-DD. */
  session_date?: string;
  session_format?: string;
  session_language?: string;
  placement_id?: string;
  creative_id?: string;
  schedule_status?: GzScheduleStatus;
  result_count?: number;
  destination_type?: GzDestinationType;
  destination_host?: string;
  page_location?: string;
  page_referrer?: string;
  page_title?: string;
  /** Campaign of the visit, captured on its first page (see `campaign`). */
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
  utm_term?: string;
  utm_id?: string;
}

/** Fields an event may set besides the page context. */
export type GzParams = Partial<
  Omit<GzPayload, 'schema_version' | 'environment' | 'studio_id' | 'page_type'>
>;

/** What the page knows: the route's studio and film, the picked city. */
export interface GzPageContext {
  studio_id: string;
  page_type: GzPageType;
  film_id?: string;
  market_id?: string;
}

export interface GzSources {
  /** Whether the visitor accepted the measurement cookies. */
  consent?: () => boolean;
  /** Context of the current page, or null outside the studio pages. */
  page?: () => GzPageContext | null;
}

let sources: GzSources = {};

/** Plugs in the app's state; returns the function that unplugs it. */
export function setGzSources(next: GzSources) {
  sources = next;
  return () => {
    if (sources === next) sources = {};
  };
}

/* ------------------------------------------------------------------ */
/* Environment                                                         */
/* ------------------------------------------------------------------ */

/**
 * `qa` unless the build says `NEXT_PUBLIC_GZ_ENV=prod`: a test host can
 * never send to the production property by mistake.
 */
export const GZ_ENVIRONMENT: GzEnvironment =
  process.env.NEXT_PUBLIC_GZ_ENV === 'prod' ? 'prod' : 'qa';

/* ------------------------------------------------------------------ */
/* Routes                                                              */
/* ------------------------------------------------------------------ */

/** Studio slug, page type and film of a studio route, or null. */
export function parseStudioPath(path: string): {
  slug: string;
  page_type: GzPageType;
  film_id?: string;
} | null {
  const [first, slug, kind, id] = path
    .split('/')
    .filter(Boolean)
    .map((part) => decodeURIComponent(part));
  if (first !== 'distribuidora' || !slug) return null;
  if (!kind) return { slug, page_type: 'studio_home' };
  if (kind === 'filme' && id) return { slug, page_type: 'film', film_id: id };
  if (kind === 'noticia' && id) return { slug, page_type: 'news' };
  return null;
}

/** Whether a path is a studio page (measured only by this contract). */
export const isStudioPath = (path: string) =>
  path.split('/').filter(Boolean)[0] === 'distribuidora' &&
  path.split('/').filter(Boolean).length > 1;

/* ------------------------------------------------------------------ */
/* Campaign (UTMs)                                                     */
/* ------------------------------------------------------------------ */

const UTM_KEYS = [
  'utm_source',
  'utm_medium',
  'utm_campaign',
  'utm_content',
  'utm_term',
  'utm_id',
] as const;
type Campaign = Partial<Record<(typeof UTM_KEYS)[number], string>>;

const CAMPAIGN_STORAGE_KEY = 'gz_campaign';
let campaignCache: Campaign | null = null;

function readUtms(search: string): Campaign {
  const params = new URLSearchParams(search);
  const found: Campaign = {};
  for (const key of UTM_KEYS) {
    const value = params.get(key)?.trim();
    if (value) found[key] = value.slice(0, 100);
  }
  return found;
}

/**
 * The visit's campaign: the UTMs of the first page opened (internal links
 * never get new ones). Kept in memory, and in sessionStorage once the
 * visitor accepted, so a reload in the same visit keeps it.
 */
export function campaign(): Campaign {
  if (typeof window === 'undefined') return {};
  if (!campaignCache) {
    const landing = readUtms(window.location.search);
    let stored: Campaign = {};
    try {
      stored = JSON.parse(
        sessionStorage.getItem(CAMPAIGN_STORAGE_KEY) || '{}'
      ) as Campaign;
    } catch {
      stored = {};
    }
    campaignCache = Object.keys(landing).length ? landing : stored;
  }
  return campaignCache;
}

function persistCampaign() {
  const value = campaign();
  if (!Object.keys(value).length) return;
  try {
    sessionStorage.setItem(CAMPAIGN_STORAGE_KEY, JSON.stringify(value));
  } catch {
    /* storage blocked: the campaign stays in memory */
  }
}

/** Forgets the stored campaign (on revoked consent). */
export function clearStoredCampaign() {
  try {
    sessionStorage.removeItem(CAMPAIGN_STORAGE_KEY);
  } catch {
    /* nothing stored */
  }
}

// Read on the first load, before any client navigation drops the query
if (typeof window !== 'undefined') campaign();

/* ------------------------------------------------------------------ */
/* URLs                                                                */
/* ------------------------------------------------------------------ */

/**
 * Collection URL: origin + path, no fragment and no query except the
 * campaign UTMs when given (only on the visit's first page view).
 */
export function cleanUrl(url: string, utms: Campaign = {}): string | undefined {
  try {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) return undefined;
    const clean = new URL(parsed.origin + parsed.pathname);
    for (const [key, value] of Object.entries(utms))
      if (value) clean.searchParams.set(key, value);
    return clean.toString();
  } catch {
    return undefined;
  }
}

/** Host of a partner link (never its full URL), without `www.`. */
export function hostOf(url: string): string | undefined {
  try {
    return new URL(url).hostname.replace(/^www\./, '') || undefined;
  } catch {
    return undefined;
  }
}

/* ------------------------------------------------------------------ */
/* Push                                                                */
/* ------------------------------------------------------------------ */

type DataLayer = Record<string, unknown>[];

const hasConsent = () => {
  try {
    return sources.consent?.() === true;
  } catch {
    return false;
  }
};

const pageContext = () => {
  try {
    return sources.page?.() ?? null;
  } catch {
    return null;
  }
};

/**
 * Pushes one event with the complete context. Does nothing outside the
 * studio pages or without consent (no queue: what happened before the
 * visitor accepted is not sent later). Returns whether it was pushed.
 */
export function gzPush(event: GzEventName, params: GzParams = {}): boolean {
  if (typeof window === 'undefined' || !hasConsent()) return false;
  if (!pageContext()) return false;
  // A page's events go after its page view, which waits for the new title:
  // held until then (only for this page; dropped if the visitor leaves it)
  const path = window.location.pathname;
  if (event !== 'gz_page_view' && path !== pageViewPath) {
    pending = pending.filter((item) => item.path === path);
    pending.push({ path, event, params });
    return true;
  }
  return emit(event, params);
}

/** Events of the current page waiting for its page view. */
let pending: { path: string; event: GzEventName; params: GzParams }[] = [];
/** Path of the last page view sent. */
let pageViewPath: string | null = null;

function emit(event: GzEventName, params: GzParams): boolean {
  if (!hasConsent()) return false;
  const page = pageContext();
  if (!page) return false;
  persistCampaign();
  const gz: Record<string, unknown> = {
    schema_version: GZ_SCHEMA_VERSION,
    environment: GZ_ENVIRONMENT,
    ...page,
    ...campaign(),
    ...params,
  };
  for (const key of Object.keys(gz))
    if (gz[key] === undefined || gz[key] === null || gz[key] === '')
      delete gz[key];
  const w = window as unknown as { dataLayer?: DataLayer };
  w.dataLayer ??= [];
  w.dataLayer.push({ event, gz });
  return true;
}

/* ------------------------------------------------------------------ */
/* Page views and once-per-page rules                                  */
/* ------------------------------------------------------------------ */

let pageViewCount = 0;
let lastPageUrl: string | undefined;
/** Creatives seen / sessions queries sent in the current page view. */
const seenCreatives = new Set<string>();
let lastSessionsKey: string | null = null;

/**
 * `gz_page_view` for the screen shown now. The first one of the visit
 * carries the campaign UTMs in `page_location`; the referrer is the
 * previous studio page (clean) or, on entry, the referring site's page.
 */
export function gzPageView(title: string) {
  const location = cleanUrl(
    window.location.href,
    pageViewCount === 0 ? campaign() : {}
  );
  const referrer =
    lastPageUrl ??
    (document.referrer ? cleanUrl(document.referrer) : undefined);
  const sent = gzPush('gz_page_view', {
    page_location: location,
    page_referrer: referrer,
    page_title: title.slice(0, 100),
  });
  if (!sent) return;
  pageViewCount += 1;
  lastPageUrl = cleanUrl(window.location.href);
  pageViewPath = window.location.pathname;
  seenCreatives.clear();
  // The schedule already rendered on this page was held: keep its key
  const held = pending.filter((item) => item.path === pageViewPath);
  pending = [];
  if (!held.some((item) => item.event === 'gz_sessions_view'))
    lastSessionsKey = null;
  for (const item of held) emit(item.event, item.params);
}

/** Impression of a creative: once per placement + creative per page view. */
export function gzCreativeView(
  placement_id: string,
  creative_id: string,
  film_id?: string
) {
  const key = `${placement_id}|${creative_id}`;
  if (seenCreatives.has(key)) return;
  if (gzPush('gz_creative_view', { placement_id, creative_id, film_id }))
    seenCreatives.add(key);
}

export function gzCreativeClick(
  placement_id: string,
  creative_id: string,
  film_id?: string
) {
  gzPush('gz_creative_click', { placement_id, creative_id, film_id });
}

/** What a rendered schedule shows (call only once it has loaded or failed). */
export interface GzSessionsState {
  film_id?: string;
  session_date?: string;
  schedule_status: GzScheduleStatus;
  result_count: number;
  /** Active filters, only to tell one query from another. */
  filters?: string;
}

/**
 * `gz_sessions_view` for a rendered schedule; not repeated while the same
 * query (city, date, filters, result) stays on screen.
 */
export function gzSessionsView(state: GzSessionsState) {
  const page = pageContext();
  const key = JSON.stringify([page?.market_id, state]);
  if (key === lastSessionsKey) return;
  const sent = gzPush('gz_sessions_view', {
    film_id: state.film_id,
    session_date: state.session_date,
    schedule_status: state.schedule_status,
    result_count: state.result_count,
  });
  if (sent) lastSessionsKey = key;
}

/** A showtime as the schedule has it (see `entities/movie` `Showtime`). */
export interface GzShowtime {
  id: string;
  movie: string;
  theater: string;
  date: string;
  tech?: string;
  lang?: string;
  /** Exhibitor (network) code. */
  exhibitor_id?: string;
}

const showtimeParams = (s: GzShowtime): GzParams => ({
  film_id: s.movie,
  showtime_id: s.id,
  cinema_id: s.theater,
  exhibitor_id: s.exhibitor_id,
  session_date: s.date,
  session_format: s.tech ? codeOf(s.tech) : undefined,
  session_language: s.lang ? codeOf(s.lang) : undefined,
});

/** Last time each action was sent, to drop repeats from re-mounts. */
const recent = new Map<string, number>();

/**
 * Whether `key` was not sent in the last `ms`: a dialog mounted twice
 * (React Strict Mode, a re-render) or a double click counts once.
 */
function firstWithin(key: string, ms = 1000): boolean {
  const now = Date.now();
  const last = recent.get(key);
  if (last !== undefined && now - last < ms) return false;
  recent.set(key, now);
  return true;
}

/** When a showtime click opened its confirmation. */
export function gzShowtimeSelect(showtime: GzShowtime) {
  if (!firstWithin(`select:${showtime.id}`)) return;
  gzPush('gz_showtime_select', showtimeParams(showtime));
}

/** The trailer was opened (the embedded player gives no start signal). */
export function gzTrailerOpen(film_id: string) {
  if (!firstWithin(`trailer:${film_id}`)) return;
  gzPush('gz_trailer_open', { film_id });
}

/**
 * The confirmation's exit to the exhibitor. Once per action: a double
 * click within a second counts once. Never blocks the navigation.
 */
export function gzExhibitorClick(
  showtime: GzShowtime,
  destination_type: GzDestinationType,
  url: string
) {
  if (!firstWithin(`exit:${showtime.id}`)) return;
  gzPush('gz_exhibitor_click', {
    ...showtimeParams(showtime),
    destination_type,
    destination_host: hostOf(url),
  });
}

/** Catalog-style code of a label: "IMAX 3D" → "imax_3d", "Legendado" → "legendado". */
export function codeOf(label: string): string {
  return label
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}
