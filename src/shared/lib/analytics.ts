import { isStudioPath } from './gz';

/**
 * Google Tag Manager. Loaded on every page, but under Google's Consent Mode:
 * measurement and ads start denied and are only granted once the visitor
 * accepts the optional cookies (banner or preferences dialog). Override the
 * container with `NEXT_PUBLIC_GTM_ID`.
 */
export const GTM_ID = process.env.NEXT_PUBLIC_GTM_ID || 'GTM-WZSJ4749';

/** The Consent Mode values for a visitor's choice of optional cookies. */
export function consentModeFor(optional: boolean) {
  const value = optional ? 'granted' : 'denied';
  return {
    analytics_storage: value,
    ad_storage: value,
    ad_user_data: value,
    ad_personalization: value,
  } as const;
}

type Gtag = (...args: unknown[]) => void;

/** Tells GTM the visitor's current choice (no-op before GTM's stub exists). */
export function updateConsentMode(optional: boolean) {
  const gtag = (window as unknown as { gtag?: Gtag }).gtag;
  gtag?.('consent', 'update', consentModeFor(optional));
}

/**
 * Inline script run before anything else: sets up `dataLayer`/`gtag`, the
 * denied defaults, and, for a returning visitor who already accepted, grants
 * them at once (read from the saved store, key `grozze`), so the first page
 * view is measured. Then the official GTM loader.
 */
/** Same as `STORAGE_KEY` in shared/store (not imported: this runs in the server layout). */
const SAVED_STATE_KEY = 'grozze';

export function gtmBootstrapScript(storageKey = SAVED_STATE_KEY): string {
  const denied = JSON.stringify(consentModeFor(false));
  const granted = JSON.stringify(consentModeFor(true));
  return `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}window.gtag=gtag;
gtag('consent','default',Object.assign(${denied},{functionality_storage:'granted',security_storage:'granted',wait_for_update:500}));
try{var s=JSON.parse(localStorage.getItem(${JSON.stringify(storageKey)})||'null');if(s&&s.state&&s.state.consent&&s.state.consent.preferences){gtag('consent','update',${granted});}}catch(e){}
(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer',${JSON.stringify(GTM_ID)});`;
}

/* ------------------------------------------------------------------ */
/* dataLayer events (see docs/datalayer.md for the GTM setup)          */
/* ------------------------------------------------------------------ */

/** Every event the site sends to the dataLayer. */
export type AnalyticsEvent =
  /** Each page shown, also on client-side navigation. */
  | 'page_view'
  /** Search dialog: what was typed (once the visitor stops typing). */
  | 'search'
  /** The session dialog was opened (date, time, room of a showtime). */
  | 'select_session'
  /** Click on "Comprar" for a session: the main conversion. */
  | 'ticket_click'
  /** A trailer was opened. */
  | 'trailer_play'
  /** A movie or cinema was saved / removed from favorites. */
  | 'favorite_add'
  | 'favorite_remove'
  /** The visitor picked a city, or allowed geolocation. */
  | 'location_select'
  | 'login'
  | 'sign_up'
  | 'logout'
  /** A form sent contact details (newsletter, contact, sign-up). */
  | 'generate_lead'
  /** The visitor accepted or refused the optional cookies. */
  | 'cookie_consent'
  /** A list / rail of movies came into view, and a card of it was clicked. */
  | 'view_item_list'
  | 'select_item'
  /** A home banner slide was shown, and clicked. */
  | 'view_promotion'
  | 'select_promotion'
  /** A page was shared (native share sheet or copied link). */
  | 'share'
  /** A dialog / sheet was opened (search, location, prices, menu...). */
  | 'dialog_open'
  /** A filter chip, date or select was picked (catalog, sessions, calendar...). */
  | 'filter_select'
  /** Header, footer, menu or bottom-bar link. */
  | 'nav_click'
  /** Link to another site (cinema site, map, social profile...). */
  | 'click_outbound'
  /** Phone or e-mail link. */
  | 'contact_click'
  /** 25/50/75/90% of the page scrolled. */
  | 'scroll_depth'
  /** The address doesn't exist (404 page). */
  | 'page_not_found'
  /** Something failed for the visitor (catalog didn't load, form refused...). */
  | 'app_error'
  /** Account changes. */
  | 'profile_update'
  | 'password_reset_request'
  | 'password_reset'
  /** Calendar tools ("Semana atual", CSV export). */
  | 'calendar_action';

/** One product of a GA4 ecommerce list (a movie or cinema here). */
export interface AnalyticsItem {
  item_id: string;
  item_name: string;
  /** Genre (movie) or network (cinema). */
  item_category?: string;
  /** "movie" or "cinema". */
  item_category2?: string;
  /** Distributor (movie) or city (cinema). */
  item_brand?: string;
  item_list_id?: string;
  item_list_name?: string;
  /** Position in the list, from 0. */
  index?: number;
  promotion_id?: string;
  promotion_name?: string;
  creative_name?: string;
  creative_slot?: string;
}

/** Values GTM can read as Data Layer Variables. */
export type AnalyticsParams = Record<
  string,
  string | number | boolean | null | undefined
>;

type DataLayer = Record<string, unknown>[];

/** Keys of the previous event, cleared on the next push (see `track`). */
let lastKeys: string[] = [];

export interface AnalyticsSources {
  /** Who the visitor is (id, city, preferences, favorites): sent with every event. */
  context?: () => AnalyticsParams;
  /** Title, genre... of a movie or cinema from its id. */
  details?: (kind: 'movie' | 'cinema', id: string) => AnalyticsParams;
}

let sources: AnalyticsSources = {};

/**
 * Plugs in the app's state (see `features/shell/AnalyticsBridge`). Kept
 * out of this module so it doesn't depend on the store or the catalog.
 * Returns the function that unplugs them.
 */
export function setAnalyticsSources(next: AnalyticsSources) {
  sources = next;
  return () => {
    if (sources === next) sources = {};
  };
}

/** Details of a movie or cinema for an event (empty if not known). */
export function contentDetails(
  kind: 'movie' | 'cinema',
  id: string
): AnalyticsParams {
  try {
    return sources.details?.(kind, id) ?? {};
  } catch {
    return {};
  }
}

function contextParams(): AnalyticsParams {
  try {
    return sources.context?.() ?? {};
  } catch {
    return {};
  }
}

/**
 * Sends an event to the dataLayer, read by GTM. GTM merges every push into
 * one data model, so the previous event's keys are set to `undefined` here:
 * a `movie_id` from the last movie doesn't leak into a later search.
 * The visitor's context (`setAnalyticsSources`) goes with every event.
 * Empty values are left out. Personal data (name, e-mail) never goes in.
 *
 * Runs whatever the cookie choice: GA4 and ad tags in GTM follow Consent
 * Mode and only measure (or send cookieless pings) as the visitor allowed.
 *
 * Not on the studio pages (`/distribuidora/...`): those are measured only
 * by the `gz` contract (`shared/lib/gz`), under basic Consent Mode.
 */
export function track(
  event: AnalyticsEvent,
  params: AnalyticsParams = {},
  ecommerce?: { items: AnalyticsItem[] } & Record<string, unknown>
) {
  if (typeof window === 'undefined') return;
  if (isStudioPath(window.location.pathname)) return;
  const w = window as unknown as { dataLayer?: DataLayer };
  w.dataLayer ??= [];
  const values = Object.fromEntries(
    Object.entries({ ...contextParams(), ...params }).filter(
      ([, value]) => value !== undefined && value !== null && value !== ''
    )
  );
  const cleared = Object.fromEntries(
    lastKeys.filter((key) => !(key in values)).map((key) => [key, undefined])
  );
  lastKeys = Object.keys(values);
  if (ecommerce) {
    // Google's rule: clear the previous ecommerce object first, or its
    // items get merged into this one
    w.dataLayer.push({ ecommerce: null });
    lastKeys.push('ecommerce');
    w.dataLayer.push({ event, ...cleared, ...values, ecommerce });
  } else {
    w.dataLayer.push({ event, ...cleared, ...values });
  }
}

/** Tags of the visits the site sends to ticket sellers (`utm_*`). */
const OUTBOUND_UTM = {
  utm_source: process.env.NEXT_PUBLIC_SESSIONS_API_URL
    ? 'grozze-teste'
    : 'grozze',
  utm_medium: 'referral',
  utm_campaign: 'sessao',
} as const;

/**
 * A ticket link with the Grozze UTM tags, so the seller's analytics (and a
 * revenue report shared back) can tell which sales came from here. Keeps
 * any `utm_*` the link already has; returns the link untouched if it isn't
 * a valid http(s) URL.
 */
export function withUtm(
  url: string,
  extra: Partial<Record<'utm_content' | 'utm_term', string>> = {}
): string {
  try {
    const parsed = new URL(url);
    if (!/^https?:$/.test(parsed.protocol)) return url;
    for (const [key, value] of Object.entries({ ...OUTBOUND_UTM, ...extra }))
      if (value && !parsed.searchParams.has(key))
        parsed.searchParams.set(key, value);
    return parsed.toString();
  } catch {
    return url;
  }
}

/** Kind of page from its path, for reports by section (`page_type`). */
export function pageType(path: string): string {
  const [first = '', second] = path.split('/').filter(Boolean);
  if (!first) return 'home';
  if (first === 'distribuidora') return second ? 'distributor' : 'other';
  const types: Record<string, string> = {
    filme: 'movie',
    filmes: 'movie_list',
    cinema: 'cinema',
    cinemas: 'cinema_list',
    noticia: 'article',
    noticias: 'article_list',
    'em-breve': 'coming_soon',
    calendario: 'release_calendar',
    'minha-grozze': 'account',
    entrar: 'auth',
    cadastro: 'auth',
    'esqueci-senha': 'auth',
    'redefinir-senha': 'auth',
    admin: 'admin',
  };
  return types[first] ?? 'content';
}
