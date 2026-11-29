# Seasonal layer · Christmas 2026

Champagne satin, gold foil and black lacquer: a quiet holiday accent for exquisitedentistryla.com that sits on top of the existing black-and-champagne design system. It is decoration only. No copy, titles, metadata, schema, URLs, hours or offers changed.

## Concept

The homepage hero is the signature moment. A champagne satin ribbon draws in from both edges of the hero, meets at the top and ties into a bow. Gold-foil ornaments drop in on fine threads and swing to rest, a few stars twinkle on, and, once per session, a slow gold dust drifts down through the empty side of the frame. Above the eyebrow, "Happy Holidays" is set in the site's champagne display serif with one foil sheen passing across it.

Smaller touches carry it through the site:

| Where | What | Motion |
| --- | --- | --- |
| Header (every page) | Draped micro-lights inside the bottom edge | Two alternating twinkles, ends lit (3.6s) |
| Homepage doctor section (md+) | Black lacquer bauble with a gold deco band, and a gold finial | Drops in when seen, swings to rest, sways on hover |
| "What happens after you reach out" (lg+) | Gold stars in the empty upper corners | Twinkle in once when seen |
| Footer (every page) | "Season’s greetings" band with ornaments (lg+) and stars (md+) | Drops and twinkles once when seen |
| 404 | Black lacquer ornament above the heading | Settling pendulum (4.2s) |
| Browser tab | Gold bauble favicon | — |

Every one-off moment finishes within about 5 seconds. The only loops are the hero's ambience (below), and they have a pause button.

## Premium pass (Dec 2026)

**Phones get their own staging.** The phone hero copy is bottom-aligned, so the free band above the greeting runs from ~30px (most phones) to 130px+ (tall ones). `usePhoneBand` measures it (layout boxes, not painted ones, since the copy is mid-rise) and sets `--ex-swag-h`, `--ex-band` and `--ex-pause-top` on the hero: the swag (its own 390×96 path, fixed-width strokes) dips shallow over the greeting and deeper in the empty corner beside it, where a gold drop and a 34px bauble hang and the bow ties at 59%. Ornaments always clear the eyebrow; the ribbon always clears the greeting. Checked at 320, 360, 375, 390, 430 and 768.

**Phase and daypart.** The head script also sets `data-ex-phase` (`advent` 27 Nov–23 Dec, `eve` 24–25 Dec, `newyear` 26–31 Dec) and `data-ex-daypart` (`dusk` = local sunset ±30 min from a weekly Los Angeles sunset table, about 16:43–16:52; `night` after that until 06:50; otherwise `day`), re-checked every 10 minutes. Preview with `?phase=eve|newyear|advent` and `?daypart=day|dusk|night` (ignored when the season is off).

| | What changes |
| --- | --- |
| Day | The art rests softly; header micro-lights at 85% |
| Dusk / night | Ornaments glow (pre-rendered halos), a warm pool gathers under the swag, header lights get halos, and a slow light crosses the satin every 9s (a soft window slides across while the lit ribbon inside slides back: transform only). At night the hero's starlight keeps glimmering |
| Eve | Greeting “Merry Christmas” with a hairline flourish; footer “Merry Christmas”. Once per session (sessionStorage `ex-season-eve:christmas-2026`) the bow ties itself: tails fall, loops flip out, the knot cinches and a little starlight bursts (layers `bow-*.svg`) |
| New Year | Greeting and footer “Happy New Year”; the gold dust rises as champagne bubbles and the starlight glimmers |

**Gold dust in three depths, with a pause control.** 36 motes on desktop (12 far: tiny, slow, faint; 14 mid incl. 4 stars; 10 near: large soft pre-rendered sprites, faster, more sway), 18 on phones, all CSS. They loop, rest when the hero is off screen (IntersectionObserver) or the tab is hidden (`data-idle`), and stop with the gold star button in the hero's top right corner (“Pause holiday animations”, `aria-pressed`, remembered in localStorage `ex-season-paused`, `data-ex-paused` on `<html>`). Under reduced motion or Save-Data the button is hidden and nothing loops.

**Consent banner.** On a first visit the analytics banner docks at the bottom. `useConsentHold` sets `data-ex-hold` while it is on the page, which pauses the hero reveal at its first frame; it plays as soon as the banner leaves, or after 8s anyway (the reveal lives in the top band the banner never covers). It only observes the banner element (`section[aria-label="Analytics preferences"]`) and never changes it.

**Tap reactions.** Tapping (or hovering with a mouse) a hero ornament swings it, the bow puffs, and the doctor-section and footer ornaments swing too. Hit areas are ≥32px over the ornament only (`.ex-hit`), never over copy, links or controls; everything else is `pointer-events: none`. Decorations stay `aria-hidden`.

## How the season is decided

`src/lib/seasonal.ts` exports `christmas2026` (2026-11-27 through 2026-12-31 inclusive, America/Los_Angeles) and `buildSeasonScript()`. `vite.config.ts` injects that script inline into the `<head>` of `index.html`, and the prerender uses `dist/index.html` as its template, so every route gets it. The script runs before first paint:

1. Reads `?season=`: `christmas` previews (sessionStorage `ex-season-preview`), `off` opts out (localStorage `ex-season`), `auto` clears both.
2. Off if opted out. On if previewing, otherwise on when today's Los Angeles date is inside the range.
3. In season: sets `data-ex-season="christmas"` on `<html>`, plus `data-ex-season-motion="on"` unless the visitor prefers reduced motion or has Save-Data on. Swaps `link[rel~="icon"]` to `/seasonal/christmas-2026/icon.svg` (the apple-touch-icon is left alone). Mutation observers keep both in place.
4. Any error leaves no attribute: decorations simply don't appear.

## Performance and accessibility

- Off season: every seasonal element is `display: none` (`.ex-season-only`), and art URLs are only referenced under the season attribute, so no image downloads. The cost is ~10 KB of minified CSS and the small component code in the main bundle.
- In season: art is ~13 KB of SVG (uncompressed), loaded as CSS backgrounds. No new dependencies.
- No layout shift: the hero greeting is absolutely positioned inside the hero's top padding, the header lights are inside the header box, and the only in-flow additions (footer band, 404 ornament) are decided before first paint.
- Motion is transform, opacity and clip-path only. Below-the-fold moments wait for IntersectionObserver. The hero's gold dust (rendered only when motion is allowed) loops with a pause control and rests off screen.
- All decorative elements are `aria-hidden`. The greeting text is real text in champagne on the dark hero (well above AA). Under reduced motion everything is shown at rest.

## QA

- `npm run test:seasonal`: the exact injected script in a fake browser. Covers both date boundaries (Los Angeles midnight), the phase boundaries (local midnight 24 Dec, 26 Dec, 1 Jan), the dusk window edges and the 10-minute re-check, `?phase=`/`?daypart=` previews (ignored off season), `?season=off` persistence and reset, `?season=christmas` preview off season, reduced motion and Save-Data, the favicon swap and the fail-closed paths.
- `src/__tests__/seasonal.spec.ts` (Playwright, pinned clock): theme on in season and via preview, nothing visible off season or with `?season=off`, reduced motion, no ornament, star, bow, ribbon, tap target or pause button over hero copy or actions at 320, 360, 375, 390, 430, 768, 1024, 1440 and 1920px with no horizontal overflow; the pause control (state, persistence, hidden under reduced motion); the Eve and New Year greetings and the once-per-session Eve bow; the consent hold; and a tap swinging an ornament.
- Preview any time: `/?season=christmas`. Turn off: `/?season=off`. Reset: `/?season=auto`.

## Not themed

`exquisiteveneersla.com` only 301s to this site's `/veneers/` routes, and the static WordPress archive in `public/veneers/` is a byte-for-byte mirror with its own integrity tests. Both are deliberately left untouched.

## Next season

Leave the code in place; it switches itself off on 2027-01-01. For a new season, add a theme object, point `activeSeason` at it and refresh the art. To remove everything instead, see the "Seasonal layer" section in `CLAUDE.md`.
