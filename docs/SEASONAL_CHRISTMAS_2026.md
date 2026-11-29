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

All of it finishes within about 5 seconds. Nothing loops.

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
- Motion is transform, opacity and clip-path only. Below-the-fold moments wait for IntersectionObserver. The gold dust plays once per session (sessionStorage `ex-season-dust:christmas-2026`) and its nodes are removed afterwards.
- All decorative elements are `aria-hidden`. The greeting text is real text in champagne on the dark hero (well above AA). Under reduced motion everything is shown at rest.

## QA

- `npm run test:seasonal`: the exact injected script in a fake browser. Covers both date boundaries (Los Angeles midnight), `?season=off` persistence and reset, `?season=christmas` preview off season, reduced motion and Save-Data, the favicon swap and the fail-closed paths.
- `src/__tests__/seasonal.spec.ts` (Playwright, pinned clock): theme on in season and via preview, nothing visible off season or with `?season=off`, reduced motion, and no ornament, star, bow or ribbon over hero copy or actions at 320, 375, 768 and 1440px, with no horizontal overflow.
- Preview any time: `/?season=christmas`. Turn off: `/?season=off`. Reset: `/?season=auto`.

## Not themed

`exquisiteveneersla.com` only 301s to this site's `/veneers/` routes, and the static WordPress archive in `public/veneers/` is a byte-for-byte mirror with its own integrity tests. Both are deliberately left untouched.

## Next season

Leave the code in place; it switches itself off on 2027-01-01. For a new season, add a theme object, point `activeSeason` at it and refresh the art. To remove everything instead, see the "Seasonal layer" section in `CLAUDE.md`.
