# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview
Modern React + TypeScript dental website with comprehensive performance optimizations, SEO features, and professional service pages. Built with Vite, shadcn/ui, and deployed on Vercel.

## Tech Stack
- **Framework**: React 18 + TypeScript
- **Build Tool**: Vite 5
- **UI Components**: shadcn/ui + Radix UI
- **Styling**: Tailwind CSS + custom theme
- **State Management**: React Query (@tanstack/react-query)
- **Routing**: React Router v6 with lazy loading
- **Forms**: native forms + Formspree (React Hook Form/Zod were unused and removed)
- **Animations**: CSS transitions/keyframes + a tiny IntersectionObserver layer — see "Motion & conversion system" below. Framer Motion was removed in `936f6f0` for ~115KB — don't reintroduce it (or any motion library). Reduced motion is honored everywhere (CSS blocks in `src/index.css`, `prefersReducedMotion()` in `src/lib/motion.ts`, `usePerformance().isReducedMotion` for hero video)
- **Analytics / Observability**: GA4 + Consent Mode v2, with consent-gated Vercel Analytics + Speed Insights (Sentry was removed — it was never wired)
- **Deployment**: Vercel (preview per branch; production deploys from `main`). A legacy `netlify.toml` remains but Vercel is primary.

## Development Commands

### Essential Commands
```bash
nvm use 18               # Required: Node 18.19+
npm run dev              # Dev server @ http://localhost:8080
npm run lint             # ESLint (add -- --fix to auto-fix)
npm run typecheck        # tsc --noEmit — `npm run build` does NOT typecheck (see below)
npm run build            # Production bundle (runs generate:fallbacks automatically)
npm run build:prod       # Full pipeline: image optimization + build (mirrors production)
npm run preview          # Serve dist/ @ http://localhost:4173 for QA
npm run check:seo        # Verify canonical/OG/JSON-LD in built HTML
```

### Content & Testing Commands
```bash
npm run generate:blog    # Rebuild blog data from Blog-Content/ exports
npm run test:content     # Validate service/geo page content quality
npm run test:redirects   # Redirect regression (requires Vercel routing: npx vercel dev --listen 127.0.0.1:8899 --yes)
node test-browser.js     # Puppeteer smoke test (requires dev/preview server running)
```

### Pre-commit Workflow
```bash
npm run lint && npm run typecheck && npm run build
```

**`vite build` does not typecheck.** Vite strips types via esbuild without ever calling `tsc`, so a
green build says nothing about type correctness — type errors ship silently. `npm run typecheck`
(`tsc -p tsconfig.app.json --noEmit`) is the only gate that catches them; it runs in CI
(`.github/workflows/ci.yml`) and belongs in your local loop before every commit.

Note `tsconfig.app.json` sets `strict: false`, so the checker only catches hard errors (broken
interfaces, impossible narrowing, readonly/mutable mismatches) — not missing null guards. Don't read
a clean `typecheck` as "fully type-safe".

### Environment Setup
Copy `.env.example` to `.env` and set `VITE_GSC_VERIFICATION` for Google Search Console.

## Architecture & Code Organization

### Project Structure
```
src/
├── components/ui/       # shadcn/ui primitives - extend these for new UI
├── components/          # Feature components (blog/, video-hero/, mobile/)
├── pages/               # Route components - own their PageSEO config
├── data/                # Static content + generatedBlogPosts.ts (auto-generated)
├── hooks/               # Custom hooks (mobile detection, animations, perf)
├── utils/               # Helpers including centralizedSchemas.ts for SEO
├── constants/           # Business hours, contact info (single source of truth)
├── App.tsx              # Routing with lazy-loaded pages (Suspense fallbacks; the only error boundary is the blog's BlogErrorBoundary)
scripts/                 # Build automation (image optimizer, blog generator, SEO checks)
public/lovable-uploads/  # Referenced image ORIGINALS only (not a dumping ground) → runtime webp/avif in public/optimized/ (generated, gitignored)
```

### Key Architectural Patterns

1. **Lazy Loading**: All pages use React.lazy() with Suspense/PageLoader fallbacks
2. **Static Fallbacks**: `npm run generate:fallbacks` (runs automatically in build) renders service/geo routes to `public/<slug>.html` for SEO crawlers
3. **Blog Pipeline**: Legacy WordPress exports in `Blog-Content/` → `npm run generate:blog` → `src/data/generatedBlogPosts.ts` (+ it re-chains `generate:blog-index` so `blogIndex.json` never goes stale). NEVER hand-edit the generated file — regeneration silently discards hand edits. Durable per-post state lives in `scripts/generate-blog-posts.mjs`: `UNPUBLISHED_SLUGS` (retired posts that 301 elsewhere) and `SEO_OVERRIDES` (hand-tuned seoTitle/seoDescription). Content fixes (links, typos) go in the `Blog-Content/` source exports. List surfaces (blog listing, related-article cards, transformation-story cross-links, sitemap page) import the lightweight `src/data/blogIndex.ts` (typed accessors over the generated `blogIndex.json`); only `BlogPostContainer` and its post-view components import the full `@/data/blogPosts` dataset (~392KB chunk) — keep it that way.
4. **Route Categories**: Main pages, service pages, geo landing pages (`/beverly-hills-dentist`), blog (`/blog/:slug`), transformation stories
5. **Hero Media**: Looping hero videos render through `VideoHero` → `Desktop/MobileVideoHero` → `VideoBackground` (one shared chain; lazy-loaded via IntersectionObserver + idle scheduling). Every video-backed hero uses `/public/lovable-uploads/exquisite-black-gold-hero.png` as its canonical poster. Keep that poster visible until playback actually starts; a player `ready` event alone must not hide it. The same image is the static fallback for reduced motion, constrained connections, and `preferStaticOnMobile`. The two explicit `useGradient` routes remain poster-free because they have no hero video.

### Performance Optimizations
- **Manual chunking**: `react-vendor` and `ui-vendor` chunks in Vite config (the `motion-vendor` and dead `sentry` chunks were removed along with their libraries)
- **Image pipeline**: `Image.tsx` sibling-swaps `.png`→`.webp` in the same folder; `OptimizedImage` serves derivatives from `public/optimized/` (GENERATED by `npm run optimize:images`, gitignored). `src/utils/optimizedImageManifest.json` (generated by `scripts/validate-images.js`) maps each optimized base name to its available sizes — a manifest, NOT a fetch list. `scripts/validate-images.js` fails the build if a referenced image is missing. Keep `public/lovable-uploads/` to referenced originals only — don't bulk-add raw uploads (a one-time cleanup already pruned 104 unreferenced files).
- **Code splitting**: Enabled CSS code splitting
- **Bundle analysis**: Terser minification with console dropping in production
- **Deferred loading**: Third-party scripts loaded after main content

### SEO & Content Management
- **PageSEO Component**: Route components use `<PageSEO path="/route-slug">` which handles canonical URLs via `getCanonicalUrl()` helper
- **Structured Data**: Centralized schemas in `src/utils/centralizedSchemas.ts` and `src/components/ServiceStructuredData.tsx`
- **Sitemap**: Auto-generated during build via Vite plugin (`generateXmlSitemap`)
- **Crawler-visible HTML (AEO)**: AI crawlers (GPTBot, ClaudeBot, PerplexityBot) don't run JavaScript, so `scripts/prerender-static.ts` must carry each page's real copy, not just the hero. Service/location config pages mirror their template sections + FAQs automatically. For hand-built pages, keep copy in a JSX-free data module (e.g. `src/data/treatmentPageContent.ts`) that both the page and the prerender import — never type static-only copy that the rendered page doesn't show. Any route with `faqItems` gets an FAQPage in its static graph; `FAQStructuredData` skips its Helmet copy when that prerendered FAQPage exists, so a URL never carries two.
- **llms.txt**: generated into `dist/` by `scripts/generate-llms-txt.ts` (`npm run generate:llms`, part of `build`) from contact constants, practice facts, `PRACTICE_SERVICES` and route metadata. There is no `public/llms.txt`; edit the sources, not the output.

## Development Workflow

### Component Development
- Use existing shadcn/ui components from `components/ui/`
- Use `@/` path alias for imports (configured in vite.config.ts)
- Maintain mobile-first responsive design approach
- When duplicating UI, start from shadcn primitives

### Styling Patterns
- **Layout**: Use `.section-container` (defined in `src/index.css`) to constrain sections—centers content, caps width at ~1200px, responsive padding via `clamp()`
- **Section spacing**: Apply `py-16 md:py-24` on `<section>`, wrap inner content in `<div className="section-container">`
- **Narrow columns**: Nest `max-w-3xl mx-auto text-center` inside section-container for storytelling blocks
- **Colors**: Custom gold theme with black variants
- **Animations**: use `<Reveal>` / `<SectionHeading>` (see "Motion & conversion system"); the legacy `fade-in`/`gpu-slide-in`/`section-animate` classes still exist for old pages but don't add new uses
- **Tokens**: `text-ink` (headings), `bg-ivory` (warm section background), `text-champagne` (gold accent on dark backgrounds), `text-gold`/`text-gold-dark` on light. Accent words in headings use the gold display serif (`<em>` inside `SectionHeading`, or `accent-serif`). Cards: `rounded-2xl border border-gold/15` + soft long shadow
- **Gradients on phones**: the legacy phone rule that repainted every `div[class*="bg-gradient"]` and `.min-h-screen` white is gone (2026-12). It had turned dark heroes white-on-white and washed out blog card photos. Never reintroduce a class-substring override; `mobile-design.spec.ts` guards it
- **Neutrals are warm**: Tailwind `gray-50/100/200` and the `--muted`/`--accent`/`--border`/`--input` tokens are warm grays that sit with `bg-ivory`. Don't add blue, purple or green utility colors to page sections
- **Buttons**: `.cta-glow` uses `overflow: clip` so a flex button can't shrink below its label; rows of two or more buttons need `sm:flex-wrap`

### CTA & Button System
- Use `Button` component (or `ConversionButton`) for CTAs—includes lift/scale transition and `.cta-glow` sheen
- Keep CTA containers `relative overflow-hidden` for the sheen effect
- For static buttons (pagination, toolbars), add `.button-static` class
- Arrow icons: wrap with `group` and `transition-transform duration-300 group-hover:translate-x-1.5`
- **Contrast (WCAG AA)**: brand gold is a dark bronze (`hsl(38 24% 37%)`). Gold/primary buttons use WHITE text (~6.5:1). Do NOT revert to black-on-gold (~3.2:1, fails AA). Gold text/link buttons use gold-dark (~4.7:1 on white); red (destructive) / black buttons keep white text. Set in both `button.tsx` (cva) and the authoritative `!important` overrides in `src/index.css`.

### Accessibility baseline
- Reduced motion: `prefers-reduced-motion` media blocks in `src/index.css` cover CSS animation; JS-driven motion (hero video autoplay) checks `usePerformance().isReducedMotion`. (Framer Motion and its `MotionConfig` wrapper were removed with the library.)
- `SkipToContent` is rendered and `<main id="main-content">` exists (WCAG 2.4.1); don't drop either.
- `.heading-lg` / `.paragraph` utility classes are now defined in `src/index.css` (they were used on Contact/Services/ClientExperience but previously undefined).

### Form Submissions
- Contact forms use Formspree (`https://formspree.io/f/xkgknpkl`)
- Include honeypot field (`bot-field`) for spam protection
- Call `trackFormSubmission('contact_form')` only after the endpoint confirms success; it emits the canonical GA4 `generate_lead` and a privacy-safe Vercel event, never a direct Ads conversion label
- Business hours/address sourced from `src/constants/contact.ts`
- **Address + maps**: wherever the practice address (`ADDRESS`) is displayed, render `<OpenInMapsButton source="…" />` (`src/components/OpenInMapsButton.tsx`) beside it — opens `GOOGLE_MAPS_SHORT_URL` in a new tab with directions analytics. `Footer` and `PracticeLocationSection` already ship their own maps buttons (don't double up); never add one to JSON-LD/schema occurrences.

## Build & Deployment

### CI (pre-merge gate)
`.github/workflows/ci.yml` runs on PRs into `main`/`staging`. The existing `verify-prod` /
`verify-staging` workflows only smoke-test the live site *after* a deploy; this one runs on the PR
itself, in three parallel jobs:
- **Lint & content QA** — `lint`, `typecheck`, `test:content`, `test:blog`
- **Build & SEO acceptance** — full `build`, then `check:seo` and `test:seo` (needs `fetch-depth: 0`
  so `generate-file-dates.mjs` can derive real `<lastmod>` values, and pre-installs `netlify-cli`
  because `test:seo` boots `netlify dev` against `dist/`)
- **E2E** — Playwright (chromium + webkit), which boots the dev server itself

### Build Configuration
- **Target**: ES2015 for broader compatibility
- **Minification**: Terser with console removal in production
- **Source Maps**: Development only to reduce bundle size
- **Chunk Size Limit**: 1000kb warning threshold

### Vercel Configuration
- **Project**: linked via `.vercel/`; `vercel.json` sets `trailingSlash: true`
- **Preview deploy**: `vercel deploy` → unique `*.vercel.app` URL (also auto-created on branch push). Use previews for client review.
- **Production**: pushing to `main` auto-deploys to `exquisitedentistryla.com`; or run `vercel --prod`. Do not deploy to production without sign-off.
- **Build**: `npm run build` → `dist/` (image optimization + static prerender + sitemap/search-index)
- **Analytics**: `RouteAwareObservability` owns manual GA SPA page views and consent-gated Vercel/Speed Insights; safe GA events and redaction live in `src/utils/googleAnalytics.ts`. Follow `docs/ga4-measurement-plan.md` and never add automatic page views or direct Ads conversion labels.
- A legacy `netlify.toml` remains for redirect testing only (`npm run test:redirects`).

## Motion & conversion system (2026-10)
Built for one goal: more new patients reaching out. Full rationale, analytics evidence and QA notes: `docs/DESIGN_MOTION_2026-10.md`.
- **Fail-open reveals**: `src/main.tsx` calls `enableMotion()`, which adds `html.motion-ok` only when IntersectionObserver exists and the visitor hasn't asked for reduced motion. `[data-reveal]` content is hidden pre-reveal ONLY under that class — crawlers, failed bundles, print and reduced motion always get the full page. Never hide content any other way (a page-wide fade was removed for hiding content after navigation; `unobstructed-visit.spec.ts` guards it).
- **Primitives**: `components/motion/Reveal.tsx` (`variant="up|down|left|right|scale|blur|fade|wipe"`, `delay` ms for stagger), `components/SectionHeading.tsx` (eyebrow + title + copy as one reveal), `components/motion/CountUp.tsx` (factual numbers only), `components/motion/AnimatedHeadline.tsx` (hero word-rise; preserves the heading's text/accessible name), `hooks/use-in-view.ts` (one shared IntersectionObserver per option set). Utilities in `index.css`: `.eyebrow`, `.lift-card`, `.zoom-media`, `.link-sweep`, `.draw-rule`, `.status-dot`.
- **Motion rules**: transform/opacity/clip-path only (no layout properties → no CLS); no infinite idle loops (the only loops are the hero scroll cue and the live "open" dot); never put `clip-path` on the element being observed (IntersectionObserver then never reports it — the `wipe` variant clips the CHILD); avoid large `filter: blur()` layers (huge blurred blobs in the footer made WebKit drop paint tiles near the top of the page — use radial gradients).
- **Hero** (`VideoHero` → `HeroBackdrop` + `HeroContent`, shared by ~23 routes): scene lights up from black, two gold threads draw, one glint passes, words rise, copy/CTAs/proof cascade in; desktop media layer has a gentle scroll parallax. The poster `<img>` itself is never transformed on mobile (`hero-placeholder.spec.ts` requires poster box == section box). Optional props: `eyebrow`, `phoneCta` (full-width tap-to-call on phones, "or call" link on desktop, plus live `OfficeStatus`). Titles' `.text-gold` accent renders as champagne serif on the dark hero.
- **OfficeStatus** (`components/OfficeStatus.tsx` + `utils/officeHours.ts`): "Open now · until 6 PM" / "Opens Monday at 8 AM", computed in America/Los_Angeles after mount (never baked into prerendered HTML). `utils/officeHours.ts` must stay in sync with `BUSINESS_HOURS`.
- **Mobile action bar** (`components/MobileActionBar.tsx`, `lib/mobileActionBar.ts`): phones only (<768px), slides up after ~55% of a viewport of scroll, hides while a text field is focused, excluded on `/schedule-consultation/`, `/contact/`, `/lp/chatgpt/`, `/sitemap`. Holds Call · Book consultation (analytics source `mobile_action_bar`). While visible it sets `--mobile-action-bar-h` (68px) — the Cherry pill's mobile `bottom` adds it, so the pill rides just above the bar. Off-screen the bar is `inert` + `aria-hidden`. The footer reserves `--mobile-action-bar-space` so legal links are never covered. This is NOT the removed "quick actions" FAB — it is two direct actions, no menu.
- **Before/after sliders** (`components/ui/comparison-slider.tsx`, full contract in `docs/comparison-slider.md`): one Pointer Events path for mouse/pen/touch. Photos are never natively draggable (native image drag used to hijack desktop drags). Touch waits for an 8px slop: a vertical swipe stays a page scroll, a sideways swipe drags, a tap jumps the divider. Both photos share one `aspect-ratio` frame. An invisible native `<input type="range">` owns focus, keyboard and screen readers (excluded from the action-bar/Cherry "typing" check). Auto-peek once (50→18→82→50) when ≥55% in view after both photos load; any input cancels it. Guarded by `comparison-slider.spec.ts`.
- **Footer CTA panel** is skipped on `/`, `/schedule-consultation/` and `/contact/`, and on any page whose final band registers itself as closing (`<ConsultationBand closing>` / `<ConsultationCtaBand closing>` → `lib/closingCta.ts`), so two CTA bands never stack back to back.
- **Consultation bands**: `components/service/ConsultationBand.tsx` (treatment/geo/service pages, mid-page and closing) and `components/about/ConsultationCtaBand.tsx` (About, gallery, testimonials). Blog posts get `components/blog/BlogConsultationCta.tsx` (an inline card placed by `useInlineArticleSlot` after ~40% of the article, plus an end block). Each tracks `trackConsultationIntent` with its own `source`.
- **Website Concierge removed (2026-10-05)** to simplify the interface: the floating "Ask the Concierge" launcher/dialog and its action-bar button are gone. Don't reintroduce a floating help widget; the Cherry pill is the only floating control besides the phone action bar.
- `.cta-glow` lives in `@layer components` so positioning utilities on a Button win. Unlayered, its `position: relative` had silently pinned the (since removed) "fixed" Concierge launcher into the page flow below the footer.

## Navigation (2026-10)
- **One data source**: `src/constants/navigation.ts` feeds the desktop bar, the Services mega menu, the More panel and the mobile menu (`SERVICE_GROUPS`, `SERVICE_EXTRAS`, `DESKTOP_PRIMARY_LINKS`, `DESKTOP_MORE_GROUPS`, `MOBILE_PRIMARY_LINKS`, `MOBILE_SECONDARY_LINKS`). Every `to` must be a route in `src/App.tsx`. Active state uses `matchesPath` / `isServicesPath` / `isMorePath`, which ignore trailing slashes.
- **Components** (`src/components/nav/`): `Navbar.tsx` composes `UtilityStrip` (desktop-only 36px strip: address, live `OfficeStatus`, phone), `DesktopNav` (Services mega menu · Smile Gallery · Reviews · About · Financing · More, with a gliding gold hairline), `ServicesMegaPanel`, `MobileMenu` and `MenuGlyph`. Motion lives in `nav.css`, imported from `src/main.tsx` — never import CSS from a component, because `prerender-static.ts` and the `tsx` unit tests load components in plain Node and crash on `.css` (transform/opacity only; every resting state is the final visible state, so reduced motion and `animation: none` show the full menu).
- **Header box never changes on scroll** (CLS 0): it is `sticky top-0 lg:-top-9`, so the utility strip scrolls away while the main bar stays pinned; scrolling only swaps the background to smoked glass. The background is its own layer so the header never becomes a `backdrop-filter` root.
- **Desktop panels are disclosures, not ARIA menus**: button + `aria-expanded`/`aria-controls`. Hover opens after 140ms and closes after 240ms; a click within 600ms of a hover-open keeps it open. ArrowDown on a trigger opens and focuses the first link, arrows move between links, Escape closes and returns focus, and outside pointer, blur or navigation all close. Closed panels are `visibility: hidden`, so their links are never tabbable. An open panel dims the page with `.nav-scrim` (z-48: above the Cherry pill, below the header). The scrim takes pointer input until its 250ms visibility delay ends, so the tap that dismisses a panel never also clicks the page beneath; a press on a non-focusable spot inside a panel (photo, heading) does not close it.
- **Phones/tablets (<1024px)**: the header row is logo · Call · Book · menu (search moved inside the menu). `MobileMenu` is a Radix Dialog at z-110 (above the consent banner), full-screen on phones and a right-hand panel from 640px, with a collapsible Services group, pinned Schedule/Call actions and a visit card. Hours text there comes from `OFFICE_HOURS_SHORT` in `utils/officeHours.ts`.
- **Analytics sources**: `desktop_nav_book_button`, `desktop_nav_services_menu`, `desktop_nav_icon`, `desktop_nav_text`, `desktop_nav_strip` (directions), `mobile_nav_book_button`, `mobile_nav_icon`, `mobile_menu`, `mobile_menu_schedule_button`. Keep them stable; dashboards key on them.
- Specs: `navbar.mobile.spec.ts` (mobile/tablet header, menu flow, desktop mega menu keyboard path, More panel, one-row layout at 1024–2560px, strip scroll without shift) and `mobile-design.spec.ts`.

## Seasonal layer (Christmas 2026)
A small, optional holiday accent on top of the design system, never a re-theme. Full notes: `docs/SEASONAL_CHRISTMAS_2026.md`.
- **Date gate before first paint**: `src/lib/seasonal.ts` (no imports) defines the season (`christmas2026`: 2026-11-27 through 2026-12-31 inclusive, America/Los_Angeles) and `buildSeasonScript()`. `vite.config.ts` (`seasonalHeadScriptPlugin`) inlines that script into `index.html`, so every prerendered route gets it. It sets `<html data-ex-season="christmas">` (and `data-ex-season-motion="on"` unless reduced motion or Save-Data) and swaps the favicon to `/seasonal/christmas-2026/icon.svg`. Any error = no attribute (fails closed). Set `activeSeason = null` to ship no script at all.
- **Switches**: `?season=christmas` previews for the tab session (QA, any date), `?season=off` opts out in this browser (localStorage `ex-season`), `?season=auto` resets both.
- **Pieces** (`src/components/seasonal/HolidaySeason.tsx`, styles in `seasonal.css`, imported from `main.tsx`): homepage hero satin ribbon + bow + gold-foil ornaments + one-per-session gold dust (`<VideoHero seasonal>` — homepage only) and the "Happy Holidays" line (absolutely positioned above the eyebrow, so the hero's height never changes); micro-lights inside the header's bottom edge; an ornament drop on the homepage doctor section (md+); stars in `FirstVisitSteps` (lg+); a "Season’s greetings" band at the top of the footer; a swinging ornament above the 404 heading.
- **Rules**: everything seasonal carries `.ex-season-only` (hidden unless the attribute is set, so nothing renders or downloads off season); art is CSS background SVGs in `public/seasonal/christmas-2026/`, keyed under the attribute; motion only under `data-ex-season-motion="on"`, transform/opacity/clip-path, every one-off ends within 5s, resting state = final visible state; below-the-fold pieces play once via `SeasonPlay` (IntersectionObserver). Never place art over copy or actions — `seasonal.spec.ts` checks the hero at 320/375/768/1440. Copy stays in the site voice (no claims, offers or hours).
- **Premium pass**: the head script also sets `data-ex-phase` (advent/eve/newyear) and `data-ex-daypart` (day/dusk/night from a Los Angeles sunset table, re-checked every 10 min; preview `?phase=`/`?daypart=`). The hero's gold dust loops in three depths with a pause button (`HeroHolidayPause`, localStorage `ex-season-paused`); the hero reveal waits for the analytics banner (observed, never changed; 8s max); phones measure the free band above the greeting (`usePhoneBand`) so the swag and ornaments never reach the copy. Details: the doc above.
- **Tests**: `npm run test:seasonal` (head-script date boundaries, opt-out, preview, motion, favicon, fail-closed) and `src/__tests__/seasonal.spec.ts` (clock-pinned, so the rest of the suite is date-independent).
- **After the season**: leave it — the gate switches everything off on 2027-01-01 Los Angeles time. To remove the code later, delete `src/components/seasonal/`, `src/lib/seasonal.ts`, `public/seasonal/`, the two tests, the plugin, the `seasonal` hero prop and the component call sites (search `@/components/seasonal`).
- `exquisiteveneersla.com` (301s) and the static WordPress archive under `public/veneers/` are intentionally not themed.

## Financing (Cherry)
- Cherry is integrated two ways: the **site-wide** floating estimator (`CherryWidgetProvider`; it converts well, so since 2026-10-05 it loads on every route — homepage, booking and contact included — except the isolated `/lp/chatgpt/` landing page, `/sitemap`, and the hydrated pilot `/veneers/2-front-teeth-veneers-cost-los-angeles/` (it mounts through `HydratedTreatmentPilot` in `main.tsx`, outside `App`, so it has neither the provider nor the action bar); `useCherryWidgetRegistration` remains for page sections but no longer gates the pill; practice slug in `src/constants/cherry.ts`) and the on-page **pre-approval block** (`CherryPreApprovalSection` on `/payment-plans`) with amount entry, benefit messaging, and an apply QR.
- **Responsive floating launcher**: show the complete `Pay over time` / `No hard credit checks • 0% APR options` copy at every width. The pill is 288px wide, capped at `min(288px, calc(100vw - 24px))` on phones; narrow copy wraps instead of clipping. On phones it also steps aside (hidden + inert) while a text field or an embedded iframe (the online scheduler) has focus, so it never covers a form field above the keyboard; focus inside Cherry's own widget never counts. On phones the pill's bottom offset is `safe area + 16px + var(--mobile-action-bar-h)`, so it rides just above the mobile action bar while the bar is up (the old homepage quick-actions FAB no longer exists). Preserve these collision rules if you touch any fixed control. The pill is allowed to overlay scrolling body copy; do not treat that as a bug or collapse it to an icon.
- **Safari visibility**: keep the launcher `position: fixed` with `transform: none`. Hide it only at the true page top (≤16px) and reveal it after 96px, using visualViewport-aware scroll measurement plus hysteresis so iOS/macOS Safari toolbar jitter cannot hide it mid-scroll.
- The patient-facing apply link is built by `buildCherryApplyUrl()` in `src/constants/cherry.ts`.
- **`VERIFY-BEFORE-PUBLIC` convention** (applies to TWO files): (1) regulated Cherry financing figures + the apply/QR URL in `src/constants/cherry.ts`; (2) the Los Angeles veneer **market** cost ranges in `src/constants/veneerCosts.ts`. Both are isolated and tagged with this comment — confirm against the source (Cherry dashboard / practice sign-off) before changing or publishing. The veneer cost page (`/veneers/cost-los-angeles/`) is gated on `VENEER_COST_VERIFIED`: while it is `false` the page shows "confirmed at your consultation" instead of dollar figures. Flip it to `true` ONLY after the practice signs off on the ranges (and update the figures).
- Financing engagement is tracked via `trackFinancingEngagement` in `src/utils/vercelAnalytics.ts`.

## Veneers cluster (single pillar)
`/veneers/` is the ONE veneers pillar. Its children:
- `/veneers/cost-los-angeles/` — cost guide (`src/pages/VeneersCostGuideLosAngeles.tsx`; prices gated on `VENEER_COST_VERIFIED`, FAQ set shared via `src/data/veneers-cost-faqs.ts`)
- `/veneers/front-teeth-veneers-los-angeles/` — 2–4 front-teeth hub (`FrontTeethVeneers.tsx`)
- `/veneers/2-front-teeth-veneers-cost-los-angeles/` — scoped long-tail child that links up to the hub
- `/veneers/1-tooth-veneer-los-angeles/` — single-tooth page

Retired: `/veneers-los-angeles/` (page deleted, 301 → `/veneers/`) and the duplicate blog `choosing-veneers-for-just-one-tooth` (unpublished, 301 → `/veneers/1-tooth-veneer-los-angeles/`). Redirects are authored in `vercel.json` (authoritative) + `public/_redirects` + `LegacyRedirectHandler`. All outbound links to the second domain `exquisiteveneersla.com` were internalized — don't re-add them. Don't reintroduce invented/inconsistent veneer prices; keep neutral "quote at your consultation" until verified figures land. Local-SEO playbook for the map-pack-gated head term: `docs/seo/veneers-local-seo-playbook.md`.

## Content & Copy Voice
The site uses one consistent marketing voice — keep new/edited copy on this bar:
- Calm, declarative, plain-spoken, low-pressure, patient-respecting.
- **No** superlatives ("world-class", "luxury", "finest", "premier", "gold standard", "dramatic"), **no** Hollywood/red-carpet/celebrity framing, **no** urgency, **no** exclamation marks, **no** overreach or guarantee claims.
- Never invent or alter clinical claims, prices, timeframes, or guarantees. Remove overreach rather than restate it. Don't edit real patient testimonial quotes.
- Reference pages for tone: `src/pages/PaymentPlans.tsx`, `src/pages/Insurance.tsx`, `src/pages/DentalImplants.tsx`, `src/pages/FrontTeethVeneers.tsx`.

## Open follow-ups
- **Verify veneer cost ranges**: the practice must review `src/constants/veneerCosts.ts`, then set `VENEER_COST_VERIFIED = true` so `/veneers/cost-los-angeles/` shows figures instead of "confirmed at your consultation".
- **Geo location pages** are thin near-duplicates — differentiate or consolidate.

Resolved (kept for context): On 2026-10-12 the practice decided to **retire `exquisiteveneersla.com`** (apex + www) and 301 it onto `https://exquisitedentistryla.com/veneers/` before Flywheel hosting ends on 2026-10-23. DNS stays at GoDaddy. Host-scoped 301s in `vercel.json` (generated from `src/constants/legacyVeneersManifest.json`) are ready for the cutover — add both hostnames as normal (non-redirect) domains on this Vercel project, then point the GoDaddy A/CNAME here. Do not fetch or edit the Flywheel/WordPress site. The July 2026 "domain not used / no registrar 301 needed" note is superseded. The "Exquisite Dental" blog typo was fixed at the source exports and regenerated. The ~392KB `blogPosts` chunk was split — list surfaces now use `src/data/blogIndex.ts` (see Blog Pipeline above) and only the blog post view loads the full dataset.

## Troubleshooting

| Issue | Fix |
| --- | --- |
| Sharp install fails | `brew install vips` (macOS) or `apt install libvips-dev` |
| React Hook dep warnings | Satisfy dependencies or justify inline—don't ignore |
| Build passes but types are wrong | Expected: `vite build` never runs `tsc`. Use `npm run typecheck` |
| Drag/resize widget keeps tracking the pointer after release | Usually native `<img>` drag-and-drop swallowing `mousemove`/`mouseup`, or listeners re-created each render so cleanup removes the wrong function. Use Pointer Events with `setPointerCapture` on the element, `draggable={false}` on images, and `preventDefault()` on mouse `pointerdown` — see `src/components/ui/comparison-slider.tsx` and `docs/comparison-slider.md` |
| Formspree 403 | Endpoint rate-limits unknown origins; use localhost:8080 |
| Redirect tests fail | Start Vercel routing first: `npx vercel dev --listen 127.0.0.1:8899 --yes` (plain Vite/Netlify won't apply `vercel.json`) |
| Puppeteer test hangs | Ensure dev/preview server running before `node test-browser.js` |
| Body scroll stuck | The mobile menu is a Radix Dialog that owns the scroll lock; don't add a manual `position: fixed` body lock alongside it |

## Additional Documentation
- `docs/BUILD_WORKFLOW.md` - Full build pipeline and CI tips
- `docs/CODEX_CONTRIBUTOR_GUIDE.md` - Quick-start for AI agents
- `docs/verification.md` - End-to-end QA checklist
- `docs/comparison-slider.md` - Before/after slider input contract, 2026-10-06 rebuild and tests
