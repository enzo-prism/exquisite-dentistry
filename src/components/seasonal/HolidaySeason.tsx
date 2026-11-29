import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import {
  SEASON_PAUSED_ATTRIBUTE,
  SEASON_PAUSE_KEY,
  activeSeason,
  currentSeasonPhase,
  eveMomentStorageKey,
  seasonIsOn,
  seasonalMotionAllowed,
} from '@/lib/seasonal';

/*
 * Christmas 2026 seasonal layer (champagne, gold foil and black lacquer).
 *
 * Every piece is hidden by default (`.ex-season-only`) and only revealed by
 * the <html data-ex-season> attribute the head script sets before first
 * paint, so nothing shifts and nothing downloads off season (art is CSS
 * background SVGs from public/seasonal/christmas-2026/). Motion plays only
 * when the head script also set data-ex-season-motion="on" (no reduced
 * motion, no Save-Data); every resting state is the final visible state.
 * Styles: src/components/seasonal/seasonal.css (imported from main.tsx —
 * never import CSS from a component; prerender and unit tests load
 * components in plain Node). See docs/SEASONAL_CHRISTMAS_2026.md.
 *
 * The head script also sets data-ex-phase (advent / eve / newyear) and
 * data-ex-daypart (day / dusk / night); CSS keys the greeting, the light
 * and the ambience off those. Looping ambience (gold dust, the satin's
 * light) only runs with motion allowed, and the hero's pause button
 * (data-ex-paused on <html>, remembered in localStorage) stops it.
 */

// SSR-safe layout effect: the prerender renders these components in Node.
const useClientLayoutEffect = typeof window === 'undefined' ? useEffect : useLayoutEffect;

/** Replays a one-off pointer reaction (data-tap) on `element`. */
function react(element: Element | null) {
  if (!element || !seasonalMotionAllowed()) return;
  element.removeAttribute('data-tap');
  // Force a style flush so the same animation can start again.
  void (element as HTMLElement).offsetWidth;
  element.setAttribute('data-tap', '');
}

/** Tap (any pointer) or hover (mouse) on a decoration's hit area. */
const hitHandlers = (target: string) => ({
  onClick: (event: React.MouseEvent<HTMLElement>) => react(event.currentTarget.closest(target)),
  onPointerEnter: (event: React.PointerEvent<HTMLElement>) => {
    if (event.pointerType === 'mouse') react(event.currentTarget.closest(target));
  },
});

type Vars = React.CSSProperties & Record<`--${string}`, string | number>;

/**
 * Sets `data-play` once the element is well into view, so below-the-fold
 * moments (an ornament dropping in, stars twinkling) play when they are seen.
 * Does nothing off season or when seasonal motion is not allowed.
 */
export function SeasonPlay({
  as: Component = 'div',
  className,
  style,
  threshold = 0.45,
  children,
  ariaHidden = false,
}: {
  as?: 'div' | 'span';
  className?: string;
  style?: React.CSSProperties;
  threshold?: number;
  children?: React.ReactNode;
  ariaHidden?: boolean;
}) {
  const ref = useRef<HTMLElement | null>(null);
  const [play, setPlay] = useState(false);

  useEffect(() => {
    const element = ref.current;
    if (!element || !seasonIsOn() || !seasonalMotionAllowed()) return;
    if (typeof window.IntersectionObserver !== 'function') {
      setPlay(true);
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setPlay(true);
          io.disconnect();
        }
      },
      { threshold },
    );
    io.observe(element);
    return () => io.disconnect();
  }, [threshold]);

  return React.createElement(
    Component,
    {
      ref,
      className: cn('ex-play', className),
      style,
      'data-play': play ? '' : undefined,
      'aria-hidden': ariaHidden || undefined,
    },
    children,
  );
}

type OrnamentArt = 'gold-bauble' | 'gold-drop' | 'noir-bauble';

/** One ornament on a fine champagne thread. Positioned by its top anchor. */
function Hanging({
  art,
  width,
  thread,
  delay,
  glint = true,
  style,
  className,
}: {
  art: OrnamentArt;
  width: number;
  thread: number;
  delay?: number;
  glint?: boolean;
  style?: Vars;
  className?: string;
}) {
  return (
    <span
      className={cn('ex-hang', className)}
      style={{ ...style, '--w': `${width}px`, '--thread': `${thread}px`, '--d': `${delay ?? 0}ms` } as Vars}
    >
      <span className="ex-hang__drop">
        <span className="ex-hang__swing">
          <span className="ex-hang__thread" />
          <span className={`ex-art ex-art--${art}`} />
          {glint && <span className="ex-glint" />}
          {/* Tap or hover target (≥32px) over the ornament only; never over copy. */}
          <span className="ex-hit" {...hitHandlers('.ex-hang')} />
        </span>
      </span>
    </span>
  );
}

type Mote = {
  layer: 'far' | 'mid' | 'near';
  star: boolean;
  /** left %, size px, fall s, delay s (negative: already falling), sway px, sway s, opacity */
  x: number;
  size: number;
  fall: number;
  delay: number;
  sway: number;
  swayFor: number;
  opacity: number;
};

/** Deterministic scatter (stable between renders and builds). */
function scatter(seed: number) {
  let state = seed;
  return () => {
    state = (state * 16807) % 2147483647;
    return (state - 1) / 2147483646;
  };
}

type LayerSpec = { count: number; stars?: number; size: [number, number]; fall: [number, number]; sway: [number, number]; opacity: [number, number] };

function buildMotes(seed: number, layers: Record<Mote['layer'], LayerSpec>): Mote[] {
  const random = scatter(seed);
  const between = ([low, high]: [number, number]) => low + (high - low) * random();
  const motes: Mote[] = [];
  for (const layer of ['far', 'mid', 'near'] as const) {
    const spec = layers[layer];
    for (let index = 0; index < spec.count; index += 1) {
      const fall = between(spec.fall);
      motes.push({
        layer,
        star: index < (spec.stars ?? 0),
        // Spread evenly across the region, then jitter, so no clumps.
        x: Math.round(((index + 0.15 + random() * 0.7) / spec.count) * 1000) / 10,
        size: Math.round(between(spec.size) * 10) / 10,
        fall: Math.round(fall * 10) / 10,
        delay: -Math.round(random() * fall * 10) / 10,
        sway: Math.round(between(spec.sway)),
        swayFor: Math.round(between([3.2, 6.4]) * 10) / 10,
        opacity: Math.round(between(spec.opacity) * 100) / 100,
      });
    }
  }
  return motes;
}

// Gold dust in three depths: far (tiny, slow, faint), mid, near (large, soft,
// faster). Desktop 36 motes over the empty right of the hero; phones 18 in
// the corner beside the greeting. On 26–31 Dec they rise as champagne.
const DESKTOP_MOTES = buildMotes(2026, {
  far: { count: 12, size: [1.4, 2.4], fall: [24, 32], sway: [4, 10], opacity: [0.3, 0.5] },
  mid: { count: 14, stars: 4, size: [2.6, 4], fall: [16, 22], sway: [8, 16], opacity: [0.6, 0.85] },
  near: { count: 10, size: [7, 11], fall: [10, 14], sway: [14, 26], opacity: [0.45, 0.65] },
});
const PHONE_MOTES = buildMotes(1224, {
  far: { count: 6, size: [1.2, 2], fall: [9, 12], sway: [3, 6], opacity: [0.35, 0.55] },
  mid: { count: 7, stars: 2, size: [2.2, 3.4], fall: [6.5, 8.5], sway: [5, 9], opacity: [0.65, 0.9] },
  near: { count: 5, size: [5, 7.5], fall: [4.5, 6], sway: [7, 12], opacity: [0.45, 0.6] },
});

/** Looping gold dust (champagne bubbles at New Year). Pausable; static
 *  visitors (reduced motion, Save-Data) never get it. */
function AmbientGold({ motes }: { motes: readonly Mote[] }) {
  return (
    <div className="ex-amb">
      {motes.map((mote, index) => (
        <span
          key={index}
          className={cn('ex-mote', `ex-mote--${mote.layer}`, mote.star && 'ex-mote--star')}
          style={
            {
              left: `${mote.x}%`,
              '--s': `${mote.size}px`,
              '--t': `${mote.fall}s`,
              '--d': `${mote.delay}s`,
              '--a': `${mote.sway}px`,
              '--ta': `${mote.swayFor}s`,
              '--o': mote.opacity,
            } as Vars
          }
        >
          <i />
        </span>
      ))}
    </div>
  );
}

// Resting starlight under the swag (desktop): [left %, top %, size px, delay ms]
const HERO_SPARKS: ReadonlyArray<readonly [number, number, number, number]> = [
  [31, 74, 7, 2000],
  [47, 58, 10, 2300],
  [58, 92, 6, 2650],
  [72.5, 70, 8, 2150],
  [91, 78, 11, 2450],
  [86, 108, 6, 2800],
];

// Champagne-star burst around the bow on Christmas Eve: [x px, y px, size px]
const EVE_BURST: ReadonlyArray<readonly [number, number, number]> = [
  [-46, -14, 9],
  [-34, 22, 6],
  [-12, 40, 7],
  [16, 42, 6],
  [38, 20, 8],
  [50, -12, 7],
  [26, -30, 5],
  [-22, -30, 5],
];

/** Desktop swag geometry (viewBox 900×240): where the satin ribbon dips. */
const SWAG_PATH =
  'M-24 -8C54 66 146 96 215 94C300 92 390 40 470 15C545 42 640 106 725 104C805 102 864 52 928 -10';

/** Phone swag (viewBox 390×96): a shallow dip over the greeting, a deeper
 *  one in the empty corner beside it where the ornaments hang. */
const PHONE_SWAG_PATH = 'M-10 1C34 22 74 30 114 29C160 28 200 16 230 6C258 22 290 47 320 47C348 47 374 30 402 -8';

/**
 * The satin ribbon. Desktop scales uniformly with its box. The phone swag
 * stretches to whatever height the hero's free top band allows (measured,
 * see usePhoneBand) with fixed-width strokes, so it never reaches the
 * greeting. `lit` draws only the satin's highlight, for the moving light.
 */
function RibbonSwag({ idPrefix, phone = false, lit = false }: { idPrefix: string; phone?: boolean; lit?: boolean }) {
  // Stroke widths (viewBox units on desktop, screen px on phones) and
  // vertical offsets in viewBox units.
  const w = phone ? [8, 7, 5.6, 0.9, 0.7] : [15, 13, 10.5, 1.5, 1];
  const dy = phone ? [5, -2.6, 3.6] : [5, -2.4, 3.4];
  const path = phone ? PHONE_SWAG_PATH : SWAG_PATH;
  const width = phone ? 390 : 900;
  const stroke = phone ? { vectorEffect: 'non-scaling-stroke' as const } : {};
  const box = {
    className: 'ex-swag__ribbon',
    viewBox: phone ? '0 0 390 96' : '0 0 900 240',
    preserveAspectRatio: phone ? 'none' : undefined,
    'aria-hidden': true,
    focusable: false,
  } as const;
  if (lit) {
    return (
      <svg {...box}>
        <path d={path} fill="none" stroke="#fffaf0" strokeOpacity="0.85" strokeLinecap="round" strokeWidth={w[2] * 0.82} {...stroke} />
      </svg>
    );
  }
  return (
    <svg {...box}>
      <defs>
        <linearGradient id={`${idPrefix}-satin`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={width} y2="0">
          <stop offset="0" stopColor="#8a6a33" />
          <stop offset="0.1" stopColor="#e9d29c" />
          <stop offset="0.17" stopColor="#fff1cc" />
          <stop offset="0.26" stopColor="#c9a35c" />
          <stop offset="0.38" stopColor="#7a5a28" />
          <stop offset="0.5" stopColor="#e2c584" />
          <stop offset="0.6" stopColor="#fff3d6" />
          <stop offset="0.72" stopColor="#b48c48" />
          <stop offset="0.84" stopColor="#ecd49a" />
          <stop offset="1" stopColor="#8a6a33" />
        </linearGradient>
      </defs>
      <path d={path} fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth={w[0]} transform={`translate(0 ${dy[0]})`} {...stroke} />
      <path d={path} fill="none" stroke="#4f3914" strokeWidth={w[1]} {...stroke} />
      <path d={path} fill="none" stroke={`url(#${idPrefix}-satin)`} strokeWidth={w[2]} {...stroke} />
      <path d={path} fill="none" stroke="#fff8e3" strokeOpacity="0.55" strokeWidth={w[3]} transform={`translate(0 ${dy[1]})`} {...stroke} />
      <path d={path} fill="none" stroke="#3f2b10" strokeOpacity="0.4" strokeWidth={w[4]} transform={`translate(0 ${dy[2]})`} {...stroke} />
    </svg>
  );
}

/** Holds the hero's one-off reveal while the first-visit analytics banner
 *  is up, so it plays when the visitor can see it: released when the banner
 *  leaves the page, or after 8s anyway (the reveal lives in the hero's top
 *  band, which the bottom-docked banner never covers). Observes the banner
 *  element only; never touches it. */
const CONSENT_BANNER = 'section[aria-label="Analytics preferences"]';
const HOLD_ATTRIBUTE = 'data-ex-hold';
const HOLD_LIMIT_MS = 8000;

function useConsentHold() {
  useClientLayoutEffect(() => {
    if (!seasonIsOn() || !seasonalMotionAllowed()) return;
    const banner = document.querySelector(CONSENT_BANNER);
    const parent = banner?.parentNode;
    if (!banner || !parent || typeof MutationObserver !== 'function') return;
    const root = document.documentElement;
    root.setAttribute(HOLD_ATTRIBUTE, '');
    const observer = new MutationObserver(() => {
      if (!banner.isConnected) release();
    });
    const timer = window.setTimeout(() => release(), HOLD_LIMIT_MS);
    function release() {
      root.removeAttribute(HOLD_ATTRIBUTE);
      observer.disconnect();
      window.clearTimeout(timer);
    }
    observer.observe(parent, { childList: true });
    return release;
  }, []);
}

/**
 * Phones: the hero copy is bottom-aligned, so the free band above the
 * greeting runs from ~30px (most phones) to 130px+ (tall ones). Measure it
 * and size the phone swag so the ribbon clears the greeting and the
 * ornaments clear the eyebrow (and park the pause button under the
 * ribbon's end). Sets CSS variables on the hero; without them the CSS
 * falls back to the most compact staging.
 */
const PHONE_SWAG = {
  /** Lowest point of the ribbon over the greeting, as a share of the box. */
  overGreeting: 30 / 96,
  /** Lowest point where the bauble hangs, as a share of the box. */
  overCorner: 47 / 96,
  /** Bauble thread + body below that point (px), and the ribbon at the pause button. */
  bauble: 3 + 34 * (82 / 64),
  atPause: 34 / 96,
};

function usePhoneBand(scene: React.RefObject<HTMLDivElement | null>, enabled: boolean) {
  useClientLayoutEffect(() => {
    const element = scene.current;
    const hero = element?.parentElement;
    if (!enabled || !element || !hero || !seasonIsOn()) return;
    // Layout boxes (offsetTop), not painted ones: the copy is mid-rise
    // (translated) when this first runs.
    const topIn = (element: HTMLElement) => {
      let top = 0;
      for (let node: HTMLElement | null = element; node && node !== hero; node = node.offsetParent as HTMLElement | null) {
        top += node.offsetTop;
      }
      return top;
    };
    const measure = () => {
      const greeting = hero.querySelector<HTMLElement>('.ex-greeting');
      const next = greeting?.nextElementSibling as HTMLElement | null | undefined;
      if (!greeting || !next) return;
      const band = topIn(greeting);
      const below = topIn(next) - 10;
      const width = hero.clientWidth;
      const height = Math.max(
        22,
        Math.min(width * (96 / 390), (band - 12) / PHONE_SWAG.overGreeting, (below - PHONE_SWAG.bauble) / PHONE_SWAG.overCorner),
      );
      // The pause button (34px, 6px from the edge) clears the eyebrow
      // sideways when it can, or sits above it.
      const range = document.createRange();
      range.selectNodeContents(next);
      const textRight = range.getBoundingClientRect().right - hero.getBoundingClientRect().left;
      const clearsSideways = width - 6 - 34 >= textRight + 8;
      const underRibbon = height * PHONE_SWAG.atPause + 9;
      const pause = Math.max(4, clearsSideways ? underRibbon : Math.min(underRibbon, below - 34));
      // The bow ties at 59% of the width. When it can't clear the greeting
      // sideways (narrow phones), shrink it until its tails clear it above.
      const greetingRange = document.createRange();
      greetingRange.selectNodeContents(greeting);
      const greetingRight = greetingRange.getBoundingClientRect().right - hero.getBoundingClientRect().left;
      const clearOfGreeting = width * 0.59 - 21 >= greetingRight + 6;
      const bow = clearOfGreeting ? 42 : Math.max(28, Math.min(42, (band - 9 - height * 0.0625) / (0.8 * 0.82)));
      hero.style.setProperty('--ex-bow-w', `${Math.round(bow)}px`);
      hero.style.setProperty('--ex-swag-h', `${Math.round(height)}px`);
      hero.style.setProperty('--ex-pause-top', `${Math.round(pause)}px`);
      hero.style.setProperty('--ex-band', `${Math.round(below)}px`);
    };
    measure();
    const ro = typeof ResizeObserver === 'function' ? new ResizeObserver(measure) : null;
    // The hero keeps its size while the copy above it grows or shrinks
    // (fonts, the live office status), so watch the copy block too.
    ro?.observe(hero);
    const copy = hero.querySelector('.ex-greeting')?.parentElement;
    if (copy) ro?.observe(copy);
    document.fonts?.ready.then(measure).catch(() => undefined);
    return () => ro?.disconnect();
  }, [enabled]);
}

/**
 * Homepage hero signature moment: a champagne satin ribbon unfurls across
 * the top of the hero and ties itself into a bow, gold-foil ornaments drop
 * in on fine threads and swing to rest, and gold dust drifts in three
 * depths through the empty side of the frame. Phones get their own staging:
 * a swag across the top with the ornaments clustered in the empty corner
 * beside the greeting. At dusk and night a slow light crosses the satin and
 * the ornaments glow; on Christmas Eve the bow ties itself once per
 * session; at New Year the dust rises as champagne. Ornaments and the bow
 * swing when tapped. Everything stays clear of the copy and actions.
 */
export function HeroHolidayScene({ variant }: { variant: 'desktop' | 'mobile' }) {
  const scene = useRef<HTMLDivElement | null>(null);
  const [motion, setMotion] = useState(false);
  const [eve, setEve] = useState(false);

  useConsentHold();
  usePhoneBand(scene, variant === 'mobile');

  useClientLayoutEffect(() => {
    if (!activeSeason || !seasonIsOn() || !seasonalMotionAllowed()) return;
    setMotion(true);
    if (currentSeasonPhase() !== 'eve') return;
    const key = eveMomentStorageKey(activeSeason);
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, '1');
    } catch {
      return;
    }
    setEve(true);
  }, []);

  // Loops rest while the hero is off screen or the tab is hidden.
  useEffect(() => {
    const element = scene.current;
    if (!motion || !element) return;
    let visible = true;
    const sync = () => {
      if (visible && document.visibilityState !== 'hidden') element.removeAttribute('data-idle');
      else element.setAttribute('data-idle', '');
    };
    const io =
      typeof window.IntersectionObserver === 'function'
        ? new IntersectionObserver((entries) => {
            visible = entries.some((entry) => entry.isIntersecting);
            sync();
          })
        : null;
    io?.observe(element);
    document.addEventListener('visibilitychange', sync);
    return () => {
      io?.disconnect();
      document.removeEventListener('visibilitychange', sync);
    };
  }, [motion]);

  const mobile = variant === 'mobile';

  return (
    <div
      ref={scene}
      className={cn('ex-season-only ex-hero-scene', mobile ? 'ex-hero-scene--mobile' : 'ex-hero-scene--desktop')}
      data-moment={eve ? 'eve' : undefined}
      aria-hidden="true"
    >
      {motion && <AmbientGold motes={mobile ? PHONE_MOTES : DESKTOP_MOTES} />}
      <div className="ex-swag">
        <span className="ex-swag__glow" />
        <div className="ex-swag__wipe ex-swag__wipe--l">
          <RibbonSwag idPrefix={mobile ? 'ex-swag-ml' : 'ex-swag-dl'} phone={mobile} />
        </div>
        <div className="ex-swag__wipe ex-swag__wipe--r">
          <RibbonSwag idPrefix={mobile ? 'ex-swag-mr' : 'ex-swag-dr'} phone={mobile} />
        </div>
        {/* A slow light across the satin at dusk and night: a soft window
            slides across while the lit ribbon inside slides back, so the
            light travels along the satin whatever its shape. */}
        <span className="ex-swag__sheen">
          <span className="ex-swag__sheen-window">
            <span className="ex-swag__sheen-ribbon">
              <RibbonSwag idPrefix={mobile ? 'ex-swag-ms' : 'ex-swag-ds'} phone={mobile} lit />
            </span>
          </span>
        </span>
        {mobile ? (
          <>
            <Hanging art="gold-drop" width={12} thread={18} delay={1100} glint={false} style={{ left: '67.5%', top: '26%' }} />
            <Hanging art="gold-bauble" width={34} thread={3} delay={1300} style={{ left: '78%', top: '45.5%' }} />
          </>
        ) : (
          <>
            <Hanging art="gold-bauble" width={50} thread={58} delay={950} style={{ left: '23.9%', top: '39%' }} />
            <Hanging art="gold-drop" width={24} thread={104} delay={1200} style={{ left: '38.2%', top: '26.5%' }} />
            <Hanging art="gold-drop" width={18} thread={52} delay={1450} glint={false} style={{ left: '66%', top: '29.5%' }} />
            <Hanging art="gold-bauble" width={40} thread={26} delay={1300} style={{ left: '80.5%', top: '43%' }} />
          </>
        )}
        <span className="ex-bow">
          <span className="ex-bow__tap">
            <span className="ex-art ex-art--bow" />
            {/* Christmas Eve: the same bow in layers, so it can tie itself. */}
            <span className="ex-bow__parts">
              <span className="ex-bow__part ex-bow__part--tails" />
              <span className="ex-bow__part ex-bow__part--loop-l" />
              <span className="ex-bow__part ex-bow__part--loop-r" />
              <span className="ex-bow__part ex-bow__part--knot" />
              <span className="ex-bow__burst" />
              {EVE_BURST.map(([x, y, size], index) => (
                <span
                  key={index}
                  className="ex-bow__spark"
                  style={{ '--bx': `${x}px`, '--by': `${y}px`, '--s': `${size}px`, '--d': `${index * 40}ms` } as Vars}
                />
              ))}
            </span>
          </span>
          <span className="ex-hit" {...hitHandlers('.ex-bow__tap')} />
        </span>
        {!mobile &&
          HERO_SPARKS.map(([left, top, size, delay], index) => (
            <span
              key={index}
              className="ex-spark"
              style={{ left: `${left}%`, top: `${top}%`, '--s': `${size}px`, '--d': `${delay}ms`, '--i': index } as Vars}
            />
          ))}
      </div>
    </div>
  );
}

/**
 * "Pause holiday animations": a small gold star button in the hero's top
 * right corner, under the ribbon's end. It stops the looping ambience (gold
 * dust, the light on the satin) and remembers the choice in this browser.
 * Hidden, with nothing looping, under reduced motion or Save-Data. Render it
 * after the hero copy so it comes after the hero's actions in tab order.
 */
export function HeroHolidayPause() {
  const [paused, setPaused] = useState(false);

  useClientLayoutEffect(() => {
    let stored = false;
    try {
      stored = window.localStorage.getItem(SEASON_PAUSE_KEY) === '1';
    } catch {
      stored = false;
    }
    if (stored) {
      document.documentElement.setAttribute(SEASON_PAUSED_ATTRIBUTE, '');
      setPaused(true);
    }
  }, []);

  const toggle = () => {
    const next = !paused;
    setPaused(next);
    const root = document.documentElement;
    if (next) root.setAttribute(SEASON_PAUSED_ATTRIBUTE, '');
    else root.removeAttribute(SEASON_PAUSED_ATTRIBUTE);
    try {
      if (next) window.localStorage.setItem(SEASON_PAUSE_KEY, '1');
      else window.localStorage.removeItem(SEASON_PAUSE_KEY);
    } catch {
      // Blocked storage: the choice still holds for this page.
    }
  };

  return (
    <button
      type="button"
      className="ex-season-only ex-pause"
      aria-pressed={paused}
      aria-label="Pause holiday animations"
      onClick={toggle}
    >
      <span className="ex-pause__star" aria-hidden="true" />
      <span className="ex-pause__state" aria-hidden="true" />
    </button>
  );
}

const GREETINGS = [
  ['advent', 'Happy Holidays'],
  ['eve', 'Merry Christmas'],
  ['newyear', 'Happy New Year'],
] as const;

/** The hero greeting in the champagne display serif, above the eyebrow:
 *  "Happy Holidays" through Advent, "Merry Christmas" (with a hairline
 *  flourish) on the 24th and 25th, "Happy New Year" from the 26th. CSS shows
 *  the one for the current phase, so the right words are there before first
 *  paint. Absolutely positioned inside the hero's top padding, so it never
 *  moves the copy below it. A single foil sheen passes across it once. */
export function HeroHolidayGreeting() {
  return (
    <p className="ex-season-only ex-greeting hero-rise" style={{ '--d': '40ms' } as Vars}>
      <span className="ex-greeting__star" aria-hidden="true" />
      {GREETINGS.map(([phase, words]) => (
        <span key={phase} className="ex-greeting__script" data-for={phase}>
          {words}
          <span className="ex-greeting__sheen" aria-hidden="true">
            {words}
          </span>
        </span>
      ))}
      <span className="ex-greeting__star ex-greeting__star--small" aria-hidden="true" />
    </p>
  );
}

/** A hairline of warm micro-lights along the bottom edge of the header. */
export function HeaderLights() {
  return <span className="ex-season-only ex-lights" aria-hidden="true" />;
}

/** A single ornament that drops in on its thread when scrolled into view,
 *  swings to rest, and sways when hovered. Hang it from a section's top edge. */
export function OrnamentDrop({
  art = 'noir-bauble',
  width = 48,
  thread = 40,
  className,
}: {
  art?: OrnamentArt;
  width?: number;
  thread?: number;
  className?: string;
}) {
  return (
    <SeasonPlay as="span" ariaHidden className={cn('ex-season-only ex-drop-anchor', className)} threshold={0.6}>
      <Hanging art={art} width={width} thread={thread} delay={0} />
    </SeasonPlay>
  );
}

type Spark = { top?: string; right?: string; bottom?: string; left?: string; size: number; delay: number };

/** Four-point gold stars that twinkle a couple of times when seen, then
 *  rest softly lit. Decorative only; keep them in empty corners. */
export function SeasonSparkles({ sparks, className }: { sparks: readonly Spark[]; className?: string }) {
  return (
    <SeasonPlay ariaHidden className={cn('ex-season-only ex-sparkles', className)} threshold={0.3}>
      {sparks.map(({ size, delay, ...position }, index) => (
        <span
          key={index}
          className="ex-spark"
          style={{ ...position, '--s': `${size}px`, '--d': `${delay}ms` } as Vars}
        />
      ))}
    </SeasonPlay>
  );
}

const FOOTER_SPARKS: readonly Spark[] = [
  { top: '30%', left: '6%', size: 10, delay: 0 },
  { top: '62%', left: '11%', size: 7, delay: 500 },
  { top: '26%', right: '7%', size: 9, delay: 260 },
  { top: '58%', right: '12%', size: 6, delay: 760 },
];

/** Season's greetings band at the top of the footer, on every page. */
export function FooterHolidayGreeting() {
  return (
    <div className="ex-season-only ex-footer-greeting relative border-b border-white/[0.07]">
      <SeasonSparkles sparks={FOOTER_SPARKS} className="hidden md:block" />
      <OrnamentDrop art="gold-bauble" width={30} thread={26} className="left-[3.5%] top-0 hidden lg:block" />
      <OrnamentDrop art="gold-drop" width={15} thread={44} className="left-[7%] top-0 hidden lg:block" />
      <OrnamentDrop art="gold-drop" width={15} thread={30} className="right-[7%] top-0 hidden lg:block" />
      <OrnamentDrop art="gold-bauble" width={30} thread={52} className="right-[3.5%] top-0 hidden lg:block" />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-6 py-9 text-center md:py-11">
        <p className="ex-footer-greeting__title">
          <span className="ex-footer-greeting__rule" aria-hidden="true" />
          <span className="ex-greeting__star ex-greeting__star--small" aria-hidden="true" />
          {(
            [
              ['advent', 'Season’s greetings'],
              ['eve', 'Merry Christmas'],
              ['newyear', 'Happy New Year'],
            ] as const
          ).map(([phase, words]) => (
            <span key={phase} className="ex-footer-greeting__script" data-for={phase}>
              {words}
            </span>
          ))}
          <span className="ex-greeting__star ex-greeting__star--small" aria-hidden="true" />
          <span className="ex-footer-greeting__rule" aria-hidden="true" />
        </p>
        <p className="mt-3 max-w-xl text-balance text-sm leading-7 text-white/70">
          From Dr. Aguil and the Exquisite Dentistry team, wishing you a calm and healthy new year.
        </p>
      </div>
    </div>
  );
}

/** A black lacquer ornament swinging on its thread above the 404 heading. */
export function NotFoundOrnament() {
  return (
    <div className="ex-season-only ex-404" aria-hidden="true">
      <span className="ex-404__pendulum">
        <span className="ex-hang__thread" />
        <span className="ex-art ex-art--noir-bauble" />
        <span className="ex-glint" />
      </span>
      <span className="ex-spark" style={{ top: '38%', left: '30%', '--s': '9px', '--d': '400ms' } as Vars} />
      <span className="ex-spark" style={{ top: '70%', right: '28%', '--s': '7px', '--d': '900ms' } as Vars} />
      <span className="ex-spark" style={{ top: '18%', right: '36%', '--s': '6px', '--d': '1300ms' } as Vars} />
    </div>
  );
}
