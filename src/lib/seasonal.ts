/* ------------------------------------------------------------------ *
 * Seasonal layer: a small, optional holiday accent on top of the design
 * system, never a re-theme. See CLAUDE.md "Seasonal layer" and
 * docs/SEASONAL_CHRISTMAS_2026.md.
 *
 * Pages are prerendered and the app is a client-rendered SPA, so the
 * season is decided in the browser by a tiny inline <head> script
 * (`buildSeasonScript`, injected into index.html by vite.config.ts) that
 * sets <html data-ex-season="christmas"> before first paint. Decorations
 * switch on and off on the practice's local calendar day without a
 * redeploy, and every seasonal style in src/components/seasonal/seasonal.css
 * is keyed off that attribute. Off season, nothing renders and nothing
 * downloads (art is CSS background images).
 *
 * This module has no imports so vite.config.ts and `node --import tsx
 * --test` can load it directly.
 * ------------------------------------------------------------------ */

export const SEASON_ATTRIBUTE = 'data-ex-season';
/** Set alongside the season when one-off seasonal motion is allowed. */
export const SEASON_MOTION_ATTRIBUTE = 'data-ex-season-motion';

/** `?season=christmas` previews, `?season=off` opts out, `?season=auto` resets. */
export const SEASON_QUERY_PARAM = 'season';
/** localStorage: "off" keeps decorations off in this browser. */
export const SEASON_OPT_OUT_KEY = 'ex-season';
/** sessionStorage: "1" forces the season on for this tab (previews/QA). */
export const SEASON_PREVIEW_KEY = 'ex-season-preview';

export type SeasonName = 'christmas';

export type SeasonalTheme = {
  readonly id: string;
  readonly name: SeasonName;
  /** Inclusive local calendar days (YYYY-MM-DD) in `timeZone`. */
  readonly startsOn: string;
  readonly endsOn: string;
  readonly timeZone: string;
  /** Seasonal favicon swapped in by the head script (apple-touch-icon is left alone). */
  readonly icon: string;
};

/** From the day after Thanksgiving through New Year's Eve, Los Angeles time.
 *  Art lives in public/seasonal/christmas-2026/. */
export const christmas2026: SeasonalTheme = {
  id: 'christmas-2026',
  name: 'christmas',
  startsOn: '2026-11-27',
  endsOn: '2026-12-31',
  timeZone: 'America/Los_Angeles',
  icon: '/seasonal/christmas-2026/icon.svg',
};

/** The season this build knows about, or null to ship no seasonal script. */
export const activeSeason: SeasonalTheme | null = christmas2026;

/** sessionStorage key: the homepage gold-dust shimmer has played this session. */
export function goldDustStorageKey(theme: SeasonalTheme): string {
  return `ex-season-dust:${theme.id}`;
}

/** YYYY-MM-DD for `now` on the theme's local calendar. */
export function seasonLocalDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).format(now);
}

export function isSeasonInRange(theme: SeasonalTheme, now: Date): boolean {
  const today = seasonLocalDate(now, theme.timeZone);
  return today >= theme.startsOn && today <= theme.endsOn;
}

/** Client helper: true when the active season is switched on for this page. */
export function seasonIsOn(): boolean {
  if (typeof document === 'undefined' || !activeSeason) return false;
  return document.documentElement.getAttribute(SEASON_ATTRIBUTE) === activeSeason.name;
}

/** Client helper: one-off seasonal motion is allowed for this visitor. */
export function seasonalMotionAllowed(): boolean {
  if (typeof document === 'undefined') return false;
  return document.documentElement.getAttribute(SEASON_MOTION_ATTRIBUTE) === 'on';
}

/**
 * Inline <head> script. It runs synchronously before first paint, so
 * seasonal art never flashes in or shifts layout, and it fails closed (no
 * attribute) on any error. In season it also:
 * - marks whether one-off motion may play (not under reduced motion or
 *   Save-Data), so CSS can key every animation off that attribute;
 * - swaps the favicon links for the seasonal icon;
 * - restores the attribute if anything strips it from <html>.
 * Storage access is individually guarded because blocked site data makes
 * even the `localStorage` getter throw.
 */
export function buildSeasonScript(theme: SeasonalTheme): string {
  const config = JSON.stringify({
    attribute: SEASON_ATTRIBUTE,
    motionAttribute: SEASON_MOTION_ATTRIBUTE,
    name: theme.name,
    startsOn: theme.startsOn,
    endsOn: theme.endsOn,
    timeZone: theme.timeZone,
    param: SEASON_QUERY_PARAM,
    optOutKey: SEASON_OPT_OUT_KEY,
    previewKey: SEASON_PREVIEW_KEY,
    icon: theme.icon,
  }).replace(/</g, '\\u003c');

  return `(function(c){try{
var d=document.documentElement;
function area(n){try{return window[n]||null}catch(e){return null}}
function get(s,k){try{return s?s.getItem(k):null}catch(e){return null}}
function put(s,k,v){try{if(s){if(v===null)s.removeItem(k);else s.setItem(k,v)}}catch(e){}}
var ls=area("localStorage"),ss=area("sessionStorage"),q=null;
try{q=new URLSearchParams(window.location.search).get(c.param)}catch(e){}
if(q==="off"){put(ls,c.optOutKey,"off");put(ss,c.previewKey,null)}
else if(q===c.name){put(ls,c.optOutKey,null);put(ss,c.previewKey,"1")}
else if(q==="auto"){put(ls,c.optOutKey,null);put(ss,c.previewKey,null)}
if(q==="off"||get(ls,c.optOutKey)==="off")return;
var on=q===c.name||get(ss,c.previewKey)==="1";
if(!on){var t=new Intl.DateTimeFormat("en-CA",{year:"numeric",month:"2-digit",day:"2-digit",timeZone:c.timeZone}).format(new Date());
on=/^\\d{4}-\\d{2}-\\d{2}$/.test(t)&&t>=c.startsOn&&t<=c.endsOn}
if(!on)return;
var m=true;try{if(window.matchMedia&&window.matchMedia("(prefers-reduced-motion: reduce)").matches)m=false}catch(e){}
try{var n=navigator.connection;if(n&&n.saveData)m=false}catch(e){}
d.setAttribute(c.attribute,c.name);if(m)d.setAttribute(c.motionAttribute,"on");
try{new MutationObserver(function(){if(d.getAttribute(c.attribute)!==c.name)d.setAttribute(c.attribute,c.name);if(m&&d.getAttribute(c.motionAttribute)!=="on")d.setAttribute(c.motionAttribute,"on")}).observe(d,{attributes:true,attributeFilter:[c.attribute,c.motionAttribute]})}catch(e){}
function icons(){var l=document.querySelectorAll('link[rel~="icon"]');for(var i=0;i<l.length;i++){if(l[i].getAttribute("href")!==c.icon){l[i].setAttribute("href",c.icon);l[i].setAttribute("type","image/svg+xml");l[i].removeAttribute("sizes")}}}
icons();try{new MutationObserver(icons).observe(document.head,{childList:true})}catch(e){}
}catch(e){}})(${config});`;
}
