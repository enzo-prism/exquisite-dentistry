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

/** Where we are in December: advent → eve → newyear (see `SeasonPhase`). */
export const SEASON_PHASE_ATTRIBUTE = 'data-ex-phase';
/** Time of day on the practice's clock: day, dusk or night. */
export const SEASON_DAYPART_ATTRIBUTE = 'data-ex-daypart';
/** Review previews, ignored when the season is off: `?phase=eve|newyear|advent`, `?daypart=day|dusk|night`. */
export const SEASON_PHASE_PARAM = 'phase';
export const SEASON_DAYPART_PARAM = 'daypart';
/** How often an open tab re-checks the daypart (and phase). */
export const SEASON_CLOCK_INTERVAL_MS = 10 * 60 * 1000;
/** localStorage: "1" keeps the looping holiday ambience paused in this browser. */
export const SEASON_PAUSE_KEY = 'ex-season-paused';
/** Set on <html> while the visitor has paused the looping ambience. */
export const SEASON_PAUSED_ATTRIBUTE = 'data-ex-paused';

export type SeasonName = 'christmas';
export type SeasonPhase = 'advent' | 'eve' | 'newyear';
export type SeasonDaypart = 'day' | 'dusk' | 'night';

export const SEASON_PHASES: readonly SeasonPhase[] = ['advent', 'eve', 'newyear'];
export const SEASON_DAYPARTS: readonly SeasonDaypart[] = ['day', 'dusk', 'night'];

export type SeasonalTheme = {
  readonly id: string;
  readonly name: SeasonName;
  /** Inclusive local calendar days (YYYY-MM-DD) in `timeZone`. */
  readonly startsOn: string;
  readonly endsOn: string;
  readonly timeZone: string;
  /** Seasonal favicon swapped in by the head script (apple-touch-icon is left alone). */
  readonly icon: string;
  /** [phase, first local MM-DD]. Before the first entry counts as the first phase. */
  readonly phases: ReadonlyArray<readonly [SeasonPhase, string]>;
  /** [first local MM-DD, sunset in minutes after local midnight], one per week. */
  readonly sunsets: ReadonlyArray<readonly [string, number]>;
  /** Local sunrise (minutes after midnight); before it counts as night. */
  readonly sunrise: number;
  /** Dusk runs this many minutes either side of sunset. */
  readonly duskMinutes: number;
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
  phases: [
    ['advent', '11-27'],
    ['eve', '12-24'],
    ['newyear', '12-26'],
  ],
  // Los Angeles sunsets, late Nov – Dec 2026 (about 16:43 → 16:54).
  sunsets: [
    ['11-27', 16 * 60 + 44],
    ['12-01', 16 * 60 + 43],
    ['12-08', 16 * 60 + 43],
    ['12-15', 16 * 60 + 45],
    ['12-22', 16 * 60 + 48],
    ['12-29', 16 * 60 + 52],
  ],
  sunrise: 6 * 60 + 50,
  duskMinutes: 30,
};

/** The season this build knows about, or null to ship no seasonal script. */
// Keep the complete artwork available for preview. End automatic display after Christmas Day.
export const activeSeason: SeasonalTheme | null = { ...christmas2026, endsOn: '2026-12-25' };

/** YYYY-MM-DD for `now` on the theme's local calendar. */
export function seasonLocalDate(now: Date, timeZone: string): string {
  return new Intl.DateTimeFormat('en-CA', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    timeZone,
  }).format(now);
}

/** sessionStorage key: the once-per-session Christmas Eve bow has played. */
export function eveMomentStorageKey(theme: SeasonalTheme): string {
  return `ex-season-eve:${theme.id}`;
}

/** Local calendar day (MM-DD) and minutes after local midnight in `timeZone`. */
export function seasonLocalClock(now: Date, timeZone: string): { monthDay: string; minutes: number } {
  const parts: Record<string, string> = {};
  for (const part of new Intl.DateTimeFormat('en-US', {
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    hourCycle: 'h23',
    timeZone,
  }).formatToParts(now)) {
    parts[part.type] = part.value;
  }
  return { monthDay: `${parts.month}-${parts.day}`, minutes: (Number(parts.hour) % 24) * 60 + Number(parts.minute) };
}

/** Which part of the season `now` falls in, on the theme's local calendar. */
export function seasonPhase(theme: SeasonalTheme, now: Date): SeasonPhase {
  const { monthDay } = seasonLocalClock(now, theme.timeZone);
  let phase = theme.phases[0][0];
  for (const [name, from] of theme.phases) if (monthDay >= from) phase = name;
  return phase;
}

/** Day, dusk (about ±30 minutes around local sunset) or night, on the theme's local clock. */
export function seasonDaypart(theme: SeasonalTheme, now: Date): SeasonDaypart {
  const { monthDay, minutes } = seasonLocalClock(now, theme.timeZone);
  let sunset = theme.sunsets[0][1];
  for (const [from, at] of theme.sunsets) if (monthDay >= from) sunset = at;
  if (minutes >= sunset - theme.duskMinutes && minutes < sunset + theme.duskMinutes) return 'dusk';
  if (minutes >= sunset + theme.duskMinutes || minutes < theme.sunrise) return 'night';
  return 'day';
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

/** Client helper: the current phase (advent when unknown). */
export function currentSeasonPhase(): SeasonPhase {
  if (typeof document === 'undefined') return 'advent';
  const phase = document.documentElement.getAttribute(SEASON_PHASE_ATTRIBUTE) as SeasonPhase | null;
  return phase && SEASON_PHASES.includes(phase) ? phase : 'advent';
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
 * - restores the attribute if anything strips it from <html>;
 * - sets the phase (advent / eve / newyear) and daypart (day / dusk / night)
 *   from the practice's local calendar and clock, re-checked every 10
 *   minutes while the tab is open. `?phase=` and `?daypart=` preview them
 *   (in season only). Each is guarded separately: if the clock can't be
 *   read, the base theme still shows with no phase or daypart (CSS treats
 *   that as advent by day).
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
    phaseAttribute: SEASON_PHASE_ATTRIBUTE,
    daypartAttribute: SEASON_DAYPART_ATTRIBUTE,
    phaseParam: SEASON_PHASE_PARAM,
    daypartParam: SEASON_DAYPART_PARAM,
    phases: theme.phases,
    dayparts: SEASON_DAYPARTS,
    sunsets: theme.sunsets,
    sunrise: theme.sunrise,
    dusk: theme.duskMinutes,
    every: SEASON_CLOCK_INTERVAL_MS,
  }).replace(/</g, '\\u003c');

  return `(function(c){try{
var d=document.documentElement;
function area(n){try{return window[n]||null}catch(e){return null}}
function get(s,k){try{return s?s.getItem(k):null}catch(e){return null}}
function put(s,k,v){try{if(s){if(v===null)s.removeItem(k);else s.setItem(k,v)}}catch(e){}}
var ls=area("localStorage"),ss=area("sessionStorage"),q=null,qp=null,qd=null;
try{var u=new URLSearchParams(window.location.search);q=u.get(c.param);qp=u.get(c.phaseParam);qd=u.get(c.daypartParam)}catch(e){}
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
var pp=null,pd=null,i;for(i=0;i<c.phases.length;i++)if(qp===c.phases[i][0])pp=qp;for(i=0;i<c.dayparts.length;i++)if(qd===c.dayparts[i])pd=qd;
function clock(){try{var p={},f=new Intl.DateTimeFormat("en-US",{month:"2-digit",day:"2-digit",hour:"2-digit",minute:"2-digit",hourCycle:"h23",timeZone:c.timeZone}).formatToParts(new Date());
for(var j=0;j<f.length;j++)p[f[j].type]=f[j].value;var md=p.month+"-"+p.day,mi=(+p.hour%24)*60+(+p.minute);if(!/^\\d{2}-\\d{2}$/.test(md)||mi!==mi)return;
var ph=c.phases[0][0],sun=c.sunsets[0][1],k;for(k=0;k<c.phases.length;k++)if(md>=c.phases[k][1])ph=c.phases[k][0];for(k=0;k<c.sunsets.length;k++)if(md>=c.sunsets[k][0])sun=c.sunsets[k][1];
var dp=mi>=sun-c.dusk&&mi<sun+c.dusk?"dusk":mi>=sun+c.dusk||mi<c.sunrise?"night":"day";
d.setAttribute(c.phaseAttribute,pp||ph);d.setAttribute(c.daypartAttribute,pd||dp)}catch(e){}}
clock();try{setInterval(clock,c.every)}catch(e){}
}catch(e){}})(${config});`;
}
