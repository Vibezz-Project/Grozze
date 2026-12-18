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
