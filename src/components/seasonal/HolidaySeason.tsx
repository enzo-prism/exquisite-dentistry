import React, { useEffect, useRef, useState } from 'react';
import { cn } from '@/lib/utils';
import { activeSeason, goldDustStorageKey, seasonIsOn, seasonalMotionAllowed } from '@/lib/seasonal';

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
 */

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
        </span>
      </span>
    </span>
  );
}

// Gold dust for the homepage hero: [left %, top %, size px, delay ms, duration ms, drift px, fall px, star?]
const DUST: ReadonlyArray<readonly [number, number, number, number, number, number, number, boolean]> = [
  [8, 10, 3, 900, 3600, 10, 300, false],
  [14, 22, 2, 1250, 3300, -8, 260, false],
  [21, 6, 7, 1050, 3700, 14, 340, true],
  [27, 16, 2.5, 1500, 3200, -12, 240, false],
  [33, 26, 3, 950, 3800, 6, 380, false],
  [39, 9, 2, 1350, 3400, -6, 280, false],
  [45, 19, 8, 1150, 3600, -14, 320, true],
  [51, 12, 3, 1650, 3100, 10, 230, false],
  [57, 30, 2, 1000, 3800, -10, 360, false],
  [62, 8, 3.5, 1400, 3300, 12, 290, false],
  [68, 21, 2, 1200, 3500, -4, 330, false],
  [73, 13, 6, 1700, 3100, 8, 250, true],
  [79, 27, 2.5, 950, 3800, -12, 370, false],
  [84, 7, 3, 1450, 3400, 6, 300, false],
  [89, 18, 2, 1100, 3700, -8, 340, false],
  [94, 11, 3, 1600, 3200, 10, 260, false],
  [36, 4, 2, 1800, 3000, 4, 220, false],
  [66, 3, 2.5, 1300, 3500, -6, 310, false],
];

// Resting starlight under the swag (desktop): [left %, top %, size px, delay ms]
const HERO_SPARKS: ReadonlyArray<readonly [number, number, number, number]> = [
  [31, 74, 7, 2000],
  [47, 58, 10, 2300],
  [58, 92, 6, 2650],
  [72.5, 70, 8, 2150],
  [91, 78, 11, 2450],
  [86, 108, 6, 2800],
];

/** Desktop swag geometry (viewBox 900×240): where the satin ribbon dips. */
const SWAG_PATH =
  'M-24 -8C54 66 146 96 215 94C300 92 390 40 470 15C545 42 640 106 725 104C805 102 864 52 928 -10';

/**
 * The satin ribbon. Desktop scales uniformly with its box. Mobile draws a
 * flatter swag (stretched to a short box) with fixed-width strokes, so it
 * stays in the hero's top padding, clear of the greeting and copy.
 */
function RibbonSwag({ idPrefix, flat = false }: { idPrefix: string; flat?: boolean }) {
  // Stroke widths in viewBox units (desktop) or screen px (flat/mobile), and
  // vertical offsets in viewBox units for each mode.
  const w = flat ? [7, 6, 4.8, 0.8, 0.6] : [15, 13, 10.5, 1.5, 1];
  const dy = flat ? [9, -4.5, 6.5] : [5, -2.4, 3.4];
  const stroke = flat ? { vectorEffect: 'non-scaling-stroke' as const } : {};
  return (
    <svg
      className="ex-swag__ribbon"
      viewBox="0 0 900 240"
      preserveAspectRatio={flat ? 'none' : undefined}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id={`${idPrefix}-satin`} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="900" y2="0">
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
      <path d={SWAG_PATH} fill="none" stroke="#000" strokeOpacity="0.35" strokeWidth={w[0]} transform={`translate(0 ${dy[0]})`} {...stroke} />
      <path d={SWAG_PATH} fill="none" stroke="#4f3914" strokeWidth={w[1]} {...stroke} />
      <path d={SWAG_PATH} fill="none" stroke={`url(#${idPrefix}-satin)`} strokeWidth={w[2]} {...stroke} />
      <path d={SWAG_PATH} fill="none" stroke="#fff8e3" strokeOpacity="0.55" strokeWidth={w[3]} transform={`translate(0 ${dy[1]})`} {...stroke} />
      <path d={SWAG_PATH} fill="none" stroke="#3f2b10" strokeOpacity="0.4" strokeWidth={w[4]} transform={`translate(0 ${dy[2]})`} {...stroke} />
    </svg>
  );
}

/**
 * Homepage hero signature moment: a champagne satin ribbon unfurls across
 * the top of the hero and ties itself into a bow, gold-foil ornaments drop
 * in on fine threads and swing to rest, and (once per session) a slow gold
 * dust drifts down through the empty side of the frame. Everything sits in
 * the hero's top band and right side, clear of the copy and actions.
 */
export function HeroHolidayScene({ variant }: { variant: 'desktop' | 'mobile' }) {
  const [dust, setDust] = useState(false);

  useEffect(() => {
    if (!activeSeason || !seasonIsOn() || !seasonalMotionAllowed()) return;
    const key = goldDustStorageKey(activeSeason);
    try {
      if (window.sessionStorage.getItem(key)) return;
      window.sessionStorage.setItem(key, '1');
    } catch {
      return;
    }
    setDust(true);
    // Every mote has faded out by then; drop them from the DOM.
    const done = window.setTimeout(() => setDust(false), 5000);
    return () => window.clearTimeout(done);
  }, []);

  const mobile = variant === 'mobile';

  return (
    <div className={cn('ex-season-only ex-hero-scene', mobile ? 'ex-hero-scene--mobile' : 'ex-hero-scene--desktop')} aria-hidden="true">
      <div className="ex-swag">
        <div className="ex-swag__wipe ex-swag__wipe--l">
          <RibbonSwag idPrefix={mobile ? 'ex-swag-ml' : 'ex-swag-dl'} flat={mobile} />
        </div>
        <div className="ex-swag__wipe ex-swag__wipe--r">
          <RibbonSwag idPrefix={mobile ? 'ex-swag-mr' : 'ex-swag-dr'} flat={mobile} />
        </div>
        {mobile ? (
          <>
            <Hanging art="gold-drop" width={10} thread={10} delay={1100} glint={false} style={{ left: '66%', top: '29%' }} />
            <Hanging art="gold-bauble" width={20} thread={6} delay={1300} style={{ left: '80.5%', top: '43%' }} />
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
          <span className="ex-art ex-art--bow" />
        </span>
        {!mobile &&
          HERO_SPARKS.map(([left, top, size, delay], index) => (
            <span
              key={index}
              className="ex-spark"
              style={{ left: `${left}%`, top: `${top}%`, '--s': `${size}px`, '--d': `${delay}ms` } as Vars}
            />
          ))}
      </div>

      {dust && (
        <div className="ex-dust">
          {(mobile ? DUST.filter((_, index) => index % 2 === 0) : DUST).map(
            ([left, top, size, delay, duration, drift, fall, star], index) => (
              <span
                key={index}
                className={star ? 'ex-dust__star' : 'ex-dust__mote'}
                style={
                  {
                    left: `${left}%`,
                    top: `${top}%`,
                    '--s': `${mobile ? Math.max(2, size * 0.7) : size}px`,
                    '--d': `${delay}ms`,
                    '--t': `${Math.round(duration * 0.8)}ms`,
                    '--x': `${drift}px`,
                    '--y': `${mobile ? Math.round(fall * 0.22) : fall}px`,
                  } as Vars
                }
              />
            ),
          )}
        </div>
      )}
    </div>
  );
}

/** "Happy Holidays" in the champagne display serif, above the hero eyebrow.
 *  Absolutely positioned inside the hero's top padding, so it never moves
 *  the copy below it. A single foil sheen passes across it once. */
export function HeroHolidayGreeting() {
  return (
    <p className="ex-season-only ex-greeting hero-rise" style={{ '--d': '40ms' } as Vars}>
      <span className="ex-greeting__star" aria-hidden="true" />
      <span className="ex-greeting__script">
        Happy Holidays
        <span className="ex-greeting__sheen" aria-hidden="true">
          Happy Holidays
        </span>
      </span>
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
          <span className="ex-footer-greeting__script">Season’s greetings</span>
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
