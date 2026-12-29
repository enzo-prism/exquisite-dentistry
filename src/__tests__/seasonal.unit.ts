import { test } from 'node:test';
import assert from 'node:assert/strict';
import vm from 'node:vm';
import {
  SEASON_ATTRIBUTE,
  SEASON_CLOCK_INTERVAL_MS,
  SEASON_DAYPART_ATTRIBUTE,
  SEASON_MOTION_ATTRIBUTE,
  SEASON_PHASE_ATTRIBUTE,
  SEASON_OPT_OUT_KEY,
  SEASON_PREVIEW_KEY,
  activeSeason,
  buildSeasonScript,
  christmas2026,
  eveMomentStorageKey,
  isSeasonInRange,
  seasonDaypart,
  seasonLocalDate,
  seasonPhase,
} from '../lib/seasonal';

/*
 * The seasonal head script decides the season before first paint. These
 * tests run the exact string vite.config.ts injects into index.html inside a
 * small fake browser, so the date gate, the query switches and the
 * fail-closed paths are covered without a browser.
 */

type Visit = {
  now: string;
  search?: string;
  local?: Map<string, string>;
  session?: Map<string, string>;
  reducedMotion?: boolean;
  saveData?: boolean;
  blockedStorage?: boolean;
  brokenIntl?: boolean;
};

type Link = { attrs: Map<string, string> };

const fakeStorage = (values: Map<string, string>) => ({
  getItem: (key: string) => (values.has(key) ? values.get(key)! : null),
  setItem: (key: string, value: string) => void values.set(key, String(value)),
  removeItem: (key: string) => void values.delete(key),
});

function visit({
  now,
  search = '',
  local = new Map(),
  session = new Map(),
  reducedMotion = false,
  saveData = false,
  blockedStorage = false,
  brokenIntl = false,
}: Visit) {
  const html = new Map<string, string>();
  const links: Link[] = [
    { attrs: new Map([['rel', 'icon'], ['href', '/favicon-32x32.png'], ['type', 'image/png'], ['sizes', '32x32']]) },
    { attrs: new Map([['rel', 'apple-touch-icon'], ['href', '/apple-touch-icon.png']]) },
  ];
  const element = (link: Link) => ({
    getAttribute: (name: string) => link.attrs.get(name) ?? null,
    setAttribute: (name: string, value: string) => void link.attrs.set(name, String(value)),
    removeAttribute: (name: string) => void link.attrs.delete(name),
  });

  const window: Record<string, unknown> = {
    location: { search },
    matchMedia: (query: string) => ({ matches: reducedMotion && query.includes('prefers-reduced-motion') }),
  };
  for (const [name, values] of [['localStorage', local], ['sessionStorage', session]] as const) {
    Object.defineProperty(window, name, {
      get() {
        if (blockedStorage) throw new Error('SecurityError: storage is blocked');
        return fakeStorage(values);
      },
    });
  }

  const clock = { now: new Date(now).getTime() };
  class FixedDate extends Date {
    constructor(...args: unknown[]) {
      if (args.length === 0) super(clock.now);
      else super(...(args as [string]));
    }
  }
  const timers: Array<{ run: () => void; every: number }> = [];

  const context = {
    window,
    document: {
      documentElement: {
        getAttribute: (name: string) => html.get(name) ?? null,
        setAttribute: (name: string, value: string) => void html.set(name, String(value)),
      },
      head: {},
      querySelectorAll: (selector: string) => {
        assert.equal(selector, 'link[rel~="icon"]');
        return links.filter((link) => link.attrs.get('rel')!.split(' ').includes('icon')).map(element);
      },
    },
    navigator: { connection: saveData ? { saveData: true } : undefined },
    URLSearchParams,
    Date: FixedDate,
    Intl: brokenIntl
      ? {
          DateTimeFormat: function DateTimeFormat() {
            throw new RangeError('Intl is unavailable');
          },
        }
      : Intl,
    MutationObserver: class {
      observe() {}
    },
    setInterval: (run: () => void, every: number) => timers.push({ run, every }),
  };

  assert.ok(activeSeason, 'a season is configured for this build');
  vm.runInNewContext(buildSeasonScript(christmas2026), context);

  return {
    season: html.get(SEASON_ATTRIBUTE) ?? null,
    motion: html.get(SEASON_MOTION_ATTRIBUTE) ?? null,
    phase: html.get(SEASON_PHASE_ATTRIBUTE) ?? null,
    daypart: html.get(SEASON_DAYPART_ATTRIBUTE) ?? null,
    favicon: links[0].attrs,
    touchIcon: links[1].attrs,
    local,
    session,
    timers,
    /** Moves the page clock and fires the open tab's re-check. */
    later(iso: string) {
      clock.now = new Date(iso).getTime();
      for (const timer of timers) timer.run();
      return { phase: html.get(SEASON_PHASE_ATTRIBUTE) ?? null, daypart: html.get(SEASON_DAYPART_ATTRIBUTE) ?? null };
    },
  };
}

// 2026-11-27 00:00 and 2027-01-01 00:00 in Los Angeles (PST, UTC−8).
const SEASON_OPENS = '2026-11-27T08:00:00.000Z';
const SEASON_CLOSES = '2027-01-01T08:00:00.000Z';
const justBefore = (iso: string) => new Date(new Date(iso).getTime() - 1).toISOString();

test('the season runs from the day after Thanksgiving through New Year’s Eve, Los Angeles time', () => {
  assert.ok(activeSeason);
  assert.deepEqual(activeSeason, { ...christmas2026, endsOn: '2026-12-25' });
  assert.equal(christmas2026.startsOn, '2026-11-27');
  assert.equal(christmas2026.endsOn, '2026-12-31');
  assert.equal(christmas2026.timeZone, 'America/Los_Angeles');

  assert.equal(seasonLocalDate(new Date(justBefore(SEASON_OPENS)), christmas2026.timeZone), '2026-11-26');
  assert.equal(seasonLocalDate(new Date(SEASON_OPENS), christmas2026.timeZone), '2026-11-27');
  assert.equal(isSeasonInRange(christmas2026, new Date(justBefore(SEASON_OPENS))), false);
  assert.equal(isSeasonInRange(christmas2026, new Date(SEASON_OPENS)), true);
  assert.equal(isSeasonInRange(christmas2026, new Date(justBefore(SEASON_CLOSES))), true);
  assert.equal(isSeasonInRange(christmas2026, new Date(SEASON_CLOSES)), false);
  // Already 27 Nov in UTC but still Thanksgiving evening in Los Angeles.
  assert.equal(isSeasonInRange(christmas2026, new Date('2026-11-27T03:00:00.000Z')), false);
});

test('head script: opening boundary', () => {
  assert.deepEqual(
    { season: visit({ now: justBefore(SEASON_OPENS) }).season },
    { season: null },
  );
  const opened = visit({ now: SEASON_OPENS });
  assert.equal(opened.season, 'christmas');
  assert.equal(opened.motion, 'on');
});

test('head script: closing boundary', () => {
  assert.equal(visit({ now: justBefore(SEASON_CLOSES) }).season, 'christmas');
  const closed = visit({ now: SEASON_CLOSES });
  assert.equal(closed.season, null);
  assert.equal(closed.motion, null);
});

test('head script: ?season=off opts out and the choice persists until ?season=auto', () => {
  const local = new Map<string, string>();
  const session = new Map<string, string>([[SEASON_PREVIEW_KEY, '1']]);

  const off = visit({ now: '2026-12-15T20:00:00Z', search: '?season=off', local, session });
  assert.equal(off.season, null);
  assert.equal(off.motion, null);
  assert.equal(local.get(SEASON_OPT_OUT_KEY), 'off');
  assert.equal(session.has(SEASON_PREVIEW_KEY), false, 'opting out also ends a preview');

  assert.equal(visit({ now: '2026-12-15T20:00:00Z', local, session }).season, null, 'later visits stay off');

  const reset = visit({ now: '2026-12-15T20:00:00Z', search: '?season=auto', local, session });
  assert.equal(reset.season, 'christmas');
  assert.equal(local.has(SEASON_OPT_OUT_KEY), false);
});

test('head script: ?season=christmas previews off season for the rest of the tab session', () => {
  const local = new Map<string, string>([[SEASON_OPT_OUT_KEY, 'off']]);
  const session = new Map<string, string>();

  const preview = visit({ now: '2026-07-04T18:00:00Z', search: '?season=christmas', local, session });
  assert.equal(preview.season, 'christmas');
  assert.equal(preview.motion, 'on');
  assert.equal(session.get(SEASON_PREVIEW_KEY), '1');
  assert.equal(local.has(SEASON_OPT_OUT_KEY), false, 'previewing clears an earlier opt-out');

  assert.equal(visit({ now: '2026-07-04T18:00:00Z', local, session }).season, 'christmas', 'navigation keeps the preview');
  assert.equal(visit({ now: '2026-07-04T18:00:00Z', search: '?season=auto', local, session }).season, null);
  assert.equal(session.has(SEASON_PREVIEW_KEY), false);
});

test('head script: unknown ?season values change nothing', () => {
  assert.equal(visit({ now: '2026-12-15T20:00:00Z', search: '?season=halloween' }).season, 'christmas');
  assert.equal(visit({ now: '2026-07-04T18:00:00Z', search: '?season=halloween' }).season, null);
});

test('head script: no seasonal motion under reduced motion or Save-Data', () => {
  const reduced = visit({ now: '2026-12-15T20:00:00Z', reducedMotion: true });
  assert.equal(reduced.season, 'christmas');
  assert.equal(reduced.motion, null);

  const saveData = visit({ now: '2026-12-15T20:00:00Z', saveData: true });
  assert.equal(saveData.season, 'christmas');
  assert.equal(saveData.motion, null);
});

test('head script: swaps the favicon in season and leaves it alone off season', () => {
  const on = visit({ now: '2026-12-15T20:00:00Z' });
  assert.equal(on.favicon.get('href'), christmas2026.icon);
  assert.equal(on.favicon.get('type'), 'image/svg+xml');
  assert.equal(on.favicon.has('sizes'), false);
  assert.equal(on.touchIcon.get('href'), '/apple-touch-icon.png', 'apple-touch-icon is untouched');

  const off = visit({ now: '2027-02-01T20:00:00Z' });
  assert.equal(off.favicon.get('href'), '/favicon-32x32.png');
});

test('head script fails closed', () => {
  // Blocked site data: the date gate still works and nothing throws.
  assert.equal(visit({ now: '2026-12-15T20:00:00Z', blockedStorage: true }).season, 'christmas');
  assert.equal(visit({ now: '2026-12-15T20:00:00Z', search: '?season=off', blockedStorage: true }).season, null);
  // A broken date API means no decorations, not an error.
  assert.doesNotThrow(() => visit({ now: '2026-12-15T20:00:00Z', brokenIntl: true }));
  assert.equal(visit({ now: '2026-12-15T20:00:00Z', brokenIntl: true }).season, null);
});

test('head script is safe to inline and keys stay stable', () => {
  const script = buildSeasonScript(christmas2026);
  assert.equal(/<\/script/i.test(script), false);
  assert.equal(script.includes('<!--'), false);
  const escaped = buildSeasonScript({ ...christmas2026, icon: '/</script><b>.svg' });
  assert.equal(/<\/script/i.test(escaped), false, 'config values are escaped for inline HTML');
  assert.equal(eveMomentStorageKey(christmas2026), 'ex-season-eve:christmas-2026');
});

// Local midnight on 24 Dec, 26 Dec (PST, UTC−8).
const EVE_BEGINS = '2026-12-24T08:00:00.000Z';
const NEW_YEAR_BEGINS = '2026-12-26T08:00:00.000Z';

test('phase: advent until Christmas Eve, eve on the 24th and 25th, newyear from the 26th (local midnight)', () => {
  const phase = (iso: string) => seasonPhase(christmas2026, new Date(iso));
  assert.equal(phase(SEASON_OPENS), 'advent');
  assert.equal(phase(justBefore(EVE_BEGINS)), 'advent');
  assert.equal(phase(EVE_BEGINS), 'eve');
  assert.equal(phase('2026-12-25T20:00:00.000Z'), 'eve');
  assert.equal(phase(justBefore(NEW_YEAR_BEGINS)), 'eve');
  assert.equal(phase(NEW_YEAR_BEGINS), 'newyear');
  assert.equal(phase(justBefore(SEASON_CLOSES)), 'newyear');
  // Already the 24th in UTC, still the evening of the 23rd in Los Angeles.
  assert.equal(phase('2026-12-24T03:00:00.000Z'), 'advent');
});

test('head script: sets the phase at each local midnight, and nothing from 1 Jan', () => {
  assert.equal(visit({ now: SEASON_OPENS }).phase, 'advent');
  assert.equal(visit({ now: justBefore(EVE_BEGINS) }).phase, 'advent');
  assert.equal(visit({ now: EVE_BEGINS }).phase, 'eve');
  assert.equal(visit({ now: justBefore(NEW_YEAR_BEGINS) }).phase, 'eve');
  assert.equal(visit({ now: NEW_YEAR_BEGINS }).phase, 'newyear');
  assert.equal(visit({ now: justBefore(SEASON_CLOSES) }).phase, 'newyear');
  const january = visit({ now: SEASON_CLOSES });
  assert.deepEqual({ season: january.season, phase: january.phase, daypart: january.daypart }, { season: null, phase: null, daypart: null });
});

// 15 Dec: Los Angeles sunset is 16:45, so dusk runs 16:15 to 17:15 (PST = UTC−8).
const PST = (local: string) => new Date(`${local}-08:00`).toISOString();

test('daypart: dusk from 30 minutes before local sunset to 30 minutes after, night until sunrise', () => {
  const daypart = (iso: string) => seasonDaypart(christmas2026, new Date(iso));
  assert.equal(daypart(PST('2026-12-15T12:00:00')), 'day');
  assert.equal(daypart(justBefore(PST('2026-12-15T16:15:00'))), 'day');
  assert.equal(daypart(PST('2026-12-15T16:15:00')), 'dusk');
  assert.equal(daypart(PST('2026-12-15T17:14:59')), 'dusk');
  assert.equal(daypart(PST('2026-12-15T17:15:00')), 'night');
  assert.equal(daypart(PST('2026-12-15T23:59:00')), 'night');
  assert.equal(daypart(PST('2026-12-16T00:00:00')), 'night');
  assert.equal(daypart(PST('2026-12-16T06:49:00')), 'night');
  assert.equal(daypart(PST('2026-12-16T06:50:00')), 'day');
  // Sunset drifts later through December: 16:52 from the 29th.
  assert.equal(daypart(PST('2026-12-30T16:21:00')), 'day');
  assert.equal(daypart(PST('2026-12-30T16:22:00')), 'dusk');
  assert.equal(daypart(PST('2026-12-30T17:21:00')), 'dusk');
  assert.equal(daypart(PST('2026-12-30T17:22:00')), 'night');
});

test('head script: sets the daypart and re-checks it every 10 minutes', () => {
  const page = visit({ now: PST('2026-12-15T16:05:00') });
  assert.equal(page.daypart, 'day');
  assert.equal(page.timers.length, 1);
  assert.equal(page.timers[0].every, SEASON_CLOCK_INTERVAL_MS);
  assert.equal(SEASON_CLOCK_INTERVAL_MS, 10 * 60 * 1000);
  assert.deepEqual(page.later(PST('2026-12-15T16:15:00')), { phase: 'advent', daypart: 'dusk' });
  assert.deepEqual(page.later(PST('2026-12-15T17:15:00')), { phase: 'advent', daypart: 'night' });
  // A tab left open over midnight picks up the new phase too.
  assert.deepEqual(page.later(EVE_BEGINS), { phase: 'eve', daypart: 'night' });
  assert.equal(visit({ now: PST('2026-12-15T16:15:00') }).daypart, 'dusk');
  assert.equal(visit({ now: PST('2026-12-15T17:14:59') }).daypart, 'dusk');
  assert.equal(visit({ now: PST('2026-12-15T17:15:00') }).daypart, 'night');
});

test('head script: ?phase= and ?daypart= preview in season and are ignored off season', () => {
  const eve = visit({ now: PST('2026-12-15T12:00:00'), search: '?phase=eve&daypart=night' });
  assert.deepEqual({ phase: eve.phase, daypart: eve.daypart }, { phase: 'eve', daypart: 'night' });
  // The preview holds across the re-check.
  assert.deepEqual(eve.later(PST('2026-12-15T13:00:00')), { phase: 'eve', daypart: 'night' });

  const preview = visit({ now: '2026-07-04T18:00:00Z', search: '?season=christmas&phase=newyear&daypart=dusk' });
  assert.deepEqual({ season: preview.season, phase: preview.phase, daypart: preview.daypart }, { season: 'christmas', phase: 'newyear', daypart: 'dusk' });

  const off = visit({ now: '2027-02-10T20:00:00Z', search: '?phase=eve&daypart=night' });
  assert.deepEqual({ season: off.season, phase: off.phase, daypart: off.daypart }, { season: null, phase: null, daypart: null });
  const optedOut = visit({ now: PST('2026-12-15T12:00:00'), search: '?season=off&phase=eve' });
  assert.equal(optedOut.phase, null);

  const unknown = visit({ now: PST('2026-12-15T12:00:00'), search: '?phase=halloween&daypart=noon' });
  assert.deepEqual({ phase: unknown.phase, daypart: unknown.daypart }, { phase: 'advent', daypart: 'day' });
});
