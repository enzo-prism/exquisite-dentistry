# Welcome to your Lovable project

## Project info

**URL**: https://lovable.dev/projects/03495860-0dae-47cc-9f99-6dca02a2f426

## How can I edit this code?

There are several ways of editing your application.

**Use Lovable**

Simply visit the [Lovable Project](https://lovable.dev/projects/03495860-0dae-47cc-9f99-6dca02a2f426) and start prompting.

Changes made via Lovable will be committed automatically to this repo.

**Use your preferred IDE**

If you want to work locally using your own IDE, you can clone this repo and push changes. Pushed changes will also be reflected in Lovable.

Use Node.js 20 or newer (CI uses 22) with npm installed - [install with nvm](https://github.com/nvm-sh/nvm#installing-and-updating)

Follow these steps:

```sh
# Step 1: Clone the repository using the project's Git URL.
git clone <YOUR_GIT_URL>

# Step 2: Navigate to the project directory.
cd <YOUR_PROJECT_NAME>

# Step 3: Install the necessary dependencies.
npm i

# Step 4: Start the development server with auto-reloading and an instant preview.
npm run dev
```

### Environment variables

Copy `.env.example` to `.env` if HTML-based Google Search Console verification is needed. When `VITE_GSC_VERIFICATION` is empty, Vite omits the verification meta tag instead of shipping a placeholder. The Vite dev server picks up changes automatically, but rebuild before deploying after adding or changing a token.

**Edit a file directly in GitHub**

- Navigate to the desired file(s).
- Click the "Edit" button (pencil icon) at the top right of the file view.
- Make your changes and commit the changes.

**Use GitHub Codespaces**

- Navigate to the main page of your repository.
- Click the "Code" button (green button) near the top right.
- Select the "Codespaces" tab.
- Click on "New codespace" to launch a new Codespace environment.
- Edit files directly within the Codespace and commit and push your changes once you're done.

## What technologies are used for this project?

This project is built with .

- Vite
- TypeScript
- React
- shadcn-ui
- Tailwind CSS

## Managing Blog Content

Legacy WordPress blog posts are stored as plain text exports inside `Blog-Content/exq_dental_blog_posts`.  
Run the generator below to rebuild the TypeScript dataset whenever new files are added or existing posts are updated:

```sh
npm run generate:blog
```

This command hydrates `src/data/generatedBlogPosts.ts`, which is merged with the hand-crafted articles in `src/data/blogPosts.ts`. Re-run `npm run build` afterwards to refresh the sitemap and feeds.

> Duplicate guardrails: The generator automatically normalizes titles (e.g., strips filler words such as “guide”, “comparison”, etc.) and hashes post content. If a new export matches an existing canonical title or body, it is skipped and logged. Rename the file or update the copy only when you truly intend to replace the prior article.

### Blog Typography

Rendered blog HTML is wrapped with Tailwind’s `@tailwindcss/typography` plugin. Customize headings, paragraphs, and links by updating the `.prose` utility overrides in `src/index.css`. Avoid reintroducing the legacy `.blog-content` class—new typography adjustments should rely on Tailwind prose modifiers (e.g., `prose-lg`, `prose-neutral`) so component CTAs and widgets retain consistent spacing.

## Veneers Mini Site

`/veneers/` preserves the former `exquisiteveneersla.com` site as standalone static documents in `public/veneers/`. Original body copy, images, fonts, generated Elementor/OceanWP styles, article pages, and comparison sliders remain local. A refreshed shared header and footer connect the six original veneer navigation pages to the main practice, consultation inquiry, current contact details, and legal pages.

Known archive routes use full document navigation, keeping the main React/Tailwind styles and app shell outside the mini site. The route inventory is shared through `src/constants/legacyVeneersManifest.json`; main-site guides such as `/veneers/cost-los-angeles/` and `/veneers/front-teeth-veneers-los-angeles/` remain React pages. Ordinary builds copy the checked-in archive and do not contact the retiring domain.

An isolated measurement bridge preserves the current practice's consent controls and privacy rules without restyling the original document. It shares sanitized attribution and reports only confirmed, eligible production form successes as leads; localhost simulation, tests, failures, and honeypot submissions must never become acquisition conversions. Retired source-site trackers remain removed.

Run `npm run test:veneers` for archive integrity. With preview running, use `VENEERS_TEST_ORIGIN=http://localhost:4173 npm run test:veneers -- --browser` for the archive browser checks and `npm run test:veneers:shell` for the focused Chromium/WebKit shell, navigation, and mocked measurement suites. Use the local fixture build command in the build workflow for compiled bridge tests. After release, `npm run verify:veneers` reads the published archive and compares it with the local release manifest without submitting forms.

Regeneration uses the committed capture bundle and provenance in `archive-source/veneers/` and refreshes the audit manifest, route mirror, and source-content search index. See [the migration notes](docs/VENEERS_MIGRATION.md) and [build workflow](docs/BUILD_WORKFLOW.md) before editing generated HTML. Localhost contact submissions are simulated; successful local tests do not prove production provider delivery.

## How can I deploy this project?

Production is hosted on Vercel. Local CLI linkage lives in the gitignored `.vercel/project.json`; confirm the intended project before deploying from a fresh checkout.

Recommended flow:

1. Work on a non-`main` branch.
2. Run local QA: `npm run lint`, `npm run typecheck`, and `npm run build`, plus the applicable content, SEO, and veneers checks in `docs/verification.md`.
3. Push the branch to GitHub to trigger a Vercel preview deployment.
4. For client review, generate a shareable no-login Vercel preview link instead of sending the raw protected preview URL.
5. Only update production after preview approval, by merging/pushing `main`.

After deployment, verify the main-domain routes and deployed revision using [the release checks](docs/verification.md). A completed push or successful local preview alone does not establish that production serves the change.

Production domain:

- `https://exquisitedentistryla.com`

Preview review tips:

- Smoke test the homepage plus any changed routes before handing off the link.
- If the raw Vercel preview shows `401` or `Unauthorized`, create a `_vercel_share` review link for the client.

## Local Build & QA Checklist

Keep releases consistent by running the following commands before opening a pull request or publishing:

```sh
# Install dependencies (one time per machine)
npm install

# 1. Generate blog data (only if Blog-Content changes)
npm run generate:blog

# 2. Lint for TypeScript/React issues
npm run lint

# 3. Run the standalone TypeScript gate (the Vite build does not typecheck)
npm run typecheck

# 4. Validate content quality (services + geo pages)
npm run test:content

# 5. Build the production bundle
npm run build

# 6. Verify SEO-critical tags (canonical, OG, JSON-LD) on the built HTML
npm run check:seo

# 7. (Optional) Smoke test the built site locally
npm run preview

# 8. Redirect regression test (requires Vercel routing, not plain Vite)
npx vercel dev --listen 127.0.0.1:8899 --yes
npm run test:redirects
```

### Static HTML (SEO) verification

`npm run build` now generates static, crawlable HTML snapshots for key marketing routes in `dist/` (no bot-specific serving). To verify the initial HTML contains real content:

```sh
npm run build
npx serve -s dist

# In another terminal (adjust port if needed):
curl -s http://localhost:3000/zoom-whitening/ | rg "<title|meta name=\"description\"|<h1" | head
```

You should see the route’s `<h1>` and intro paragraph in the raw HTML response (plus a unique `<title>` + `<meta name="description">`).

If you’re deploying via **Lovable hosting**, also run the production sanity check in `docs/verification.md` to ensure your host serves `/<route>/index.html` for `/<route>/` (some SPA-style hosts incorrectly return `/index.html` for all extensionless routes, which causes duplicate meta descriptions).

### Not Found / soft‑404 verification

When deployed to Vercel, legitimate routes are prerendered into `dist/`, Vercel applies `vercel.json` redirects first, and unknown URLs should return a real 404 (preferred for SEO). The client-side Not Found route still emits `noindex` as a secondary safeguard.

To verify:

1. After deployment, visit an invalid path like `https://exquisitedentistryla.com/this-does-not-exist` and confirm the response is a 404.
2. Optionally in local dev, visit an invalid path and confirm `<meta name="robots" content="noindex,follow">` is present on the Not Found route.

`npm run build` runs image optimization, the Vite production build, static route prerendering, sitemap generation, search-index generation, and staging SEO pruning. If you add assets under `public/lovable-uploads`, the build also refreshes `src/utils/imageRegistry.json`; check git status afterwards and avoid committing timestamp-only registry churn. The generated files in `src/data/generatedBlogPosts.ts` are date-balanced automatically (between Jan 1 2020 and Nov 8 2025), so re-running the generator keeps the editorial calendar evenly spaced without manual edits.

> Need a refresher on the end-to-end verification checklist (content QA, redirect harness, static build smoke test, and GSC Live URL workflow)? See `docs/verification.md`.

> The August 10, 2026 responsive design release, root causes, prevention controls, and validation evidence are recorded in `docs/DESIGN_QA_2026-08-10.md`. The August 30, 2026 follow-up (gold-button contrast, Safari Cherry visibility, and broken social images) is in `docs/DESIGN_QA_2026-08-30.md`.

> Need a deeper walkthrough of each command, required tooling, and common pitfalls? Check `docs/BUILD_WORKFLOW.md` for the full build playbook.
>
> Dropping in via Codex? Start with `docs/CODEX_CONTRIBUTOR_GUIDE.md` for the rapid-fire orientation.
>
> Editing Cherry financing copy? Use `docs/cherry-credit-disclosure.md` and the shared constants in `src/constants/cherry.ts`; do not reintroduce unqualified credit-check language.
>
> The August 23, 2026 GA4 and Cherry release contract is recorded in `docs/GA4_CHERRY_RELEASE_2026-08-23.md`. It separates completed website work from the remaining Google Analytics and Ads Admin actions.

## Layout Utilities

- Use the shared `.section-container` helper (defined in `src/index.css`) to constrain long-form sections. It centers content, caps width at ~1200px, and applies responsive horizontal padding via `clamp()` so mobile layouts never hug the viewport edges.
- Each major section should include `py-16 md:py-24` on the `<section>` element, then wrap inner grids or stacks in a `<div className="section-container">`. This keeps vertical rhythm consistent while letting you alternate backgrounds (white, gray, black) for visual variety.
- When designing carousels (e.g., Comfort Menu, Comfort Highlights), use the built-in gradient hint classes sparingly. On mobile, hide the fades entirely with `hidden md:block` so overlays never cover card content.
- When you need a tighter column, nest a `max-w-3xl mx-auto text-center` block inside the section container rather than hardcoding margins. That pattern already ships on `/client-experience`, `/about`, `/services`, and blog landing pages—reuse it whenever you add storytelling blocks.

## Button & CTA Hover System

Primary CTAs share a single interaction model so motion feels consistent across hero sections, the navbar, and conversion widgets:

- `src/components/ui/button.tsx` centralizes the lift/scale transition, `cta-glow` sheen, and `motion-safe` guards. Prefer the `Button` component (or `ConversionButton`) over ad-hoc `<button>` elements so you get the premium hover treatment for free.
- The sheen effect lives in `src/index.css` (`.cta-glow`). Keep CTA containers `relative`/`overflow-hidden` to allow the pseudo-element sweep. Adjust opacity or speed there if you need a quieter animation for new campaigns.
- Wrap icons inside CTA buttons with a `group` and add `transition-transform duration-300 group-hover:translate-x-1.5` so arrow nudges stay synchronized with the button lift. See `HeroCtaButtons` and `ConversionButton` for working patterns.
- When a button must remain static (e.g., pagination controls or compact toolbars), append the `.button-static` helper class; it suppresses the glow, shadow, and transform without creating a new variant.
- Respect reduced-motion preferences when introducing new micro-interactions. Use `motion-safe:` utilities and verify the `prefers-reduced-motion` media queries in `src/index.css` still provide a color-only fallback.

## SEO Operations

- **Canonical URLs & redirects** – canonical host is `https://exquisitedentistryla.com` (non-www) and all indexable routes use trailing slashes. Production redirects are curated in `vercel.json`; keep `scripts/redirect-tests/legacy-urls.txt` and `scripts/redirect-tests/canonical-map.json` aligned whenever a legacy URL or canonical destination changes. Canonical tags are generated via `getCanonicalUrl` in `src/utils/schemaValidation.ts`. Older Netlify files remain only as historical/static-host references and are not the production source of truth.
- **Google Search Console** – domain-level DNS verification is the authoritative method. Populate `VITE_GSC_VERIFICATION` in `.env` (see `.env.example`) only when an additional HTML verification method is needed; otherwise the meta tag is omitted. Re-run `npm run build` and redeploy after updating a token.
- **Vercel Analytics & Speed Insights** – visitor/pageview tracking and Real Experience Score collection are both mounted once at the app shell in `src/App.tsx` via `@vercel/analytics/react` and `@vercel/speed-insights/react`. Custom events are centralized in `src/utils/vercelAnalytics.ts`; keep them low-cardinality and free of patient-entered data. See `docs/vercel-analytics-events.md` before adding or renaming events. After shipping to production, open a few live routes on desktop and mobile, trigger key conversion actions, then confirm Analytics pageviews, custom events, and Speed Insights data start appearing in Vercel (content blockers can delay or suppress collection).
- **GA4 + consent** – Consent Mode defaults are queued in `index.html` (analytics granted outside EEA/UK/CH; advertising storage stays denied); `RouteAwareObservability` sends the single manual SPA page view; safe GA events and redaction live in `src/utils/googleAnalytics.ts`. Vercel Analytics and Speed Insights mount only after opt-in. Do not add automatic page views, direct Ads conversion labels, or patient-entered dimensions. The source and Admin release contract is `docs/ga4-measurement-plan.md`.
- **Cherry financing copy** – approved credit-score and reporting language lives in `src/constants/cherry.ts`, with placement rules in `docs/cherry-credit-disclosure.md`. Keep "no hard credit check" to short badge copy only; do not use unqualified credit-check claims or older payment-plan wording.
- **Cherry floating launcher** – the full `Pay over time` / `No hard credit checks • 0% APR options` compact copy remains visible at every width. Follow the responsive and collision contract in `docs/cherry-credit-disclosure.md` and the device checks in `docs/mobile-qa.md`. Safari keeps the pill visible through toolbar-collapse jitter after the first reveal; it only hides again at the true page top.
- **Robots & sitemap** – `public/robots.txt` now blocks only known tracking parameters. Keep it in sync with any new marketing tags and re-submit the sitemap (`https://exquisitedentistryla.com/sitemap.xml`) when URLs change.
- **Hero media** – all video-backed `VideoHero` routes use the canonical abstract black-and-gold poster at `/public/lovable-uploads/exquisite-black-gold-hero.png`. It remains visible until playback starts and automatically becomes the static fallback for reduced motion, slow connections, and mobile-first hero renders. Route-level overrides require intentional design review; use `disableVideo`/`preferStaticOnMobile` to force static imagery for SEO-critical pages.
- **Structured data** – the centralized schemas in `src/utils/centralizedSchemas.ts` and `src/components/ServiceStructuredData.tsx` include map links, service channels, and service areas. Update those files when address or offerings change to keep LocalBusiness signals aligned.
- **Automated checks** – run `npm run check:seo` after `npm run build` to confirm the generated HTML still includes canonical, Open Graph, and JSON-LD blocks. The script inspects `dist/index.html` and fails fast if key tags disappear.

## Hero Media Guidelines

- `VideoHero` resolves the canonical shared poster automatically. Only pass `posterSrc` for a deliberately reviewed exception; the selected image also becomes the reduced-motion, slow-connection, or mobile fallback.
- Use `disableVideo` to force a static hero (e.g., when LCP budgets are tight) or `preferStaticOnMobile` to keep autoplay video on desktop only.
- Poster originals live in `/public/lovable-uploads`; the build generates responsive AVIF/WebP derivatives in `/public/optimized`. Keep the canonical original at 2560×1440 so the 1920px desktop derivative remains available.
- If you introduce a completely static hero, pass `useGradient` or your own background classes so the text still has adequate contrast; CTA components inherit the global hover/sheens automatically.

## Contact & Lead Capture Playbook

- **Contact hero CTA** – the `/contact` hero now exposes a “Send Us a Message” button (see `src/pages/Contact.tsx`) that calls `handleScrollToForm`, which simply `scrollIntoView`s the form container. Reuse this pattern for other long pages by attaching a `ref` to the destination block instead of hardcoding anchor hashes (keeps smooth scrolling + offset logic in React).
- **Form provider** – contact submissions are routed through Formspree (`https://formspree.io/f/xkgknpkl`). The page builds a `FormData` payload manually so we can keep local state, show inline success/error copy, and still POST to Formspree’s endpoint. Swap the URL or add hidden metadata fields directly in `handleSubmit`—no Netlify attributes remain.
- **Spam + analytics guards** – a lightweight honeypot field (`bot-field`) short circuits obvious spam while still returning a “success” UI. `trackFormSubmission('contact_form')` fires only after the form endpoint confirms a real submission and produces the canonical GA4 `generate_lead` only for non-test new-patient requests; existing-patient, vendor, benefits-only, invalid, failed, and honeypot submissions must emit no acquisition lead. See `docs/ga4-measurement-plan.md` before changing tracking.
- **Field styling** – inputs share Tailwind classes for spacing + focus states (`focus:ring-2 focus:ring-gold`). Keep the grid wrapper `grid-cols-1 md:grid-cols-2` so name/email pair on tablet/desktop while stacking on mobile. Message textarea is fixed at six rows and uses `resize-none` to avoid layout jumps.
- **Hours + address single source of truth** – the contact page mirrors the `BUSINESS_HOURS` array from `src/constants/contact.ts`. Update that file once to keep the hero sidebar, footer, and any future Schema.org blocks consistent.
- **Optional phone field** – the UI exposes a non-required `phone` input that only gets appended to the Formspree payload when populated. When wiring up new fields follow the same pattern (trim, check for content, then `formData.append`) so empty strings never overwrite CRM data downstream.
- **Regression checklist** – when editing the page, run `npm run lint` plus a manual pass of (1) hero CTA scroll, (2) successful Formspree submission (watch for a 200 response), and (3) mobile viewport in devtools to confirm the grid collapses cleanly. Add those notes to PR descriptions so future contributors know what was validated.
- **Carousels & overlays** – when you convert a grid to a horizontal snap carousel, add gradient hints only on larger screens (`hidden md:block`) and match the gradient color to the section background (for dark sections use `from-black/80`). This avoids the “white curtain” effect we fixed on the Comfort Menu.

## I want to use a custom domain - is that possible?

Yes. Lovable supports custom domains (see https://docs.lovable.dev/features/custom-domain.md). This site currently serves production from Vercel, with domains and redirect rules managed by Vercel project settings plus `vercel.json`.
