# Public visitor QA — 7 November 2026

Tested the local Next.js development server at http://localhost:3000 using the existing content (nine projects, one published article). Personas: hiring-team visitor and blog reader. This is an exploratory audit, not exhaustive cross-browser certification. No application code was changed.

## Confirmed defects

### 1. Search text disagrees with results after browser Back — P2

Steps: open `/en/blog`; search `zz-no-matching-post`; wait for zero results; press browser Back.

Actual: URL becomes `/en/blog`, the article returns, but the input still contains `zz-no-matching-post` and Clear remains visible. Expected: input and results reflect the same URL state.

Cause: `components/BlogFilters.tsx:26` initializes local state from the query only once. Synchronize query state on navigation without introducing a second competing navigation.

Evidence: [search-history.jpg](./search-history.jpg).

### 2. Clear restores a category when clearing combined filters — P2

Steps: select Backend; wait for the category URL; search `B-Trees`; wait for `?category=backend&q=B-Trees`; click Clear; wait for the debounce.

Actual: navigation briefly clears filters, then lands on `?category=backend`. A second Clear is needed. Expected: one click removes every filter.

Cause: `components/BlogFilters.tsx:64` changes local query and pushes the base URL; the debounced effect at line 38 subsequently navigates with the old category parameters. Make reset and pending search cancellation atomic. A quick category-selection/search combination also dropped the category once during testing; treat this as the same stale-parameter race, not a separate confirmed independent defect.

### 3. Information popup does not support normal keyboard interaction — P2

Steps: open Info; press Tab; press Escape.

Actual: focus stays on the opener initially, then moves to the Blog link behind the popup; Escape does nothing. The accessibility tree exposes a container rather than a named modal dialog.

Location: `components/Header.tsx:148`. Add dialog semantics, initial focus, focus containment, Escape dismissal, and focus restoration. Give the close control an explicit accessible name.

### 4. Missing article renders invalid document nesting — P2

Steps: visit `/en/blog/qa-missing-post`.

Actual: 404 content renders, but the browser reports four React errors: html inside body, invalid nesting, and duplicate mounted html/body. Return Home did work; this was not a complete navigation outage.

Cause: `app/not-found.tsx:5` adds html/body inside the existing root layout. Return only the page content from this boundary.

### 5. Search and filter accessibility information is incomplete — P2

The accessibility tree exposes the search input without the visible “search:” label. Category/tag buttons do not expose pressed state after selection. The narrow header exposes literal `[i]` and `[≡]` names and no expanded state for the menu.

Locations: `components/BlogFilters.tsx:81`, `:100`, `:111`; mobile controls in `components/Header.tsx`. Associate the search label, expose `aria-pressed` for filter chips, and name/describe menu controls and their expanded state. This was an accessibility-tree inspection, not a full screen-reader test.

### 6. Footer gives misleading freshness and visitor information — P3

Every page says “last updated: 2025” although the article is dated November 2026 and the résumé section July 2026. The displayed visitor count comes from each browser's localStorage, starting at 547; it is not a site-wide total.

Location: `components/Footer.tsx:8` and `:42`. Remove these claims or replace them with accurate data; avoid presenting a per-browser counter as site traffic.

## UX findings: hiring teams

These are design judgments grounded in the tested pages, not functional failures.

- **Make the hiring actions immediate.** The home hero spends substantial space on ASCII art, shell, age, and stack data. Résumé download is only available near the bottom of About. Add clear “View projects”, “Download résumé”, and “Contact” actions near the introduction; expose key navigation directly on desktop. Preserve the terminal aesthetic around understandable labels.
- **Projects need evidence beyond repository links.** All nine cards provide descriptions, stack, and GitHub links; there are no on-site case studies, screenshots, live-demo controls, or clear personal contribution/outcome sections. Add a short case study to the strongest two or three projects so a reviewer can assess results without examining source code.
- **Statuses are ambiguous.** RUNNING, STARTING, and STOPPED resemble process states; STOPPED can suggest a broken application. Use Active, In development, and Archived, with availability described separately.
- **Keep claims consistent.** The portfolio project's description promises bilingual support and theme toggling, but neither control is present in the tested UI. The home title says Backend Developer while the visible role says Junior Full Stack Web Developer. Align positioning and feature claims. Contact also shows a LinkedIn “Coming soon...” placeholder and freelance availability without clarifying employment availability.
- **Mobile hero delays useful content.** At an actual 390×844 CSS viewport, the hero occupies most of the initial screen. Its command line needs local horizontal scrolling. The document did not overflow horizontally in the measured home view. Reduce decorative height and promote hiring actions.

## UX findings: blog readers

- The six-minute article has multiple substantial sections but no table of contents or exposed heading permalink controls. Add section navigation for scanning and sharing.
- The cover repeats the article title and metadata already printed above it; the body opens with another near-duplicate title. This delays the actual introduction, especially on a phone.
- “grep posts…”, “cd ..”, and “nothing matches that” privilege terminal familiarity over clarity. Use Search articles, Back to blog, and a helpful empty-state suggestion while retaining decorative terminal styling.
- The shared BackLink uses browser history (`components/BackLink.tsx:11`) even though “cd ..” implies a parent location. Source inspection shows it can revisit filter states or leave the site if the previous history entry is external. The external-referrer case was not browser-tested. Prefer explicit parent links, or label history navigation “Back”.

## Checks that passed

- Dev server starts successfully; root redirects to `/en`.
- Home → About, Projects, Contact, Blog navigation works.
- About exposes a download link with the filename `ALIREZA-GHOTBI-Resume.pdf`; its target responds HTTP 200 with a valid PDF signature (106,094 bytes). PDF contents/layout were not audited.
- Contact exposes mailto, Telegram, and GitHub destinations. No external messages were sent; external destination availability was not exhaustively checked.
- Category filtering, tag filtering, matching search, and empty-result search work when exercised individually.
- Published article loads with its generated cover image. No broken article images were found in the inspected view.
- Empty comment submission triggers native required-field validation.
- Reserved username `admin` returns an explanatory error while preserving comment text.
- A local QA comment submits successfully, displays in the thread, persists after reload, and its username is restored after hydration. The one test row was removed afterward using an exact author/body match.
- Missing article displays recovery UI, and Return Home works despite the React errors above.
- TypeScript: `npx tsc --noEmit` passes.
- ESLint: `npm run lint` passes with zero errors and five warnings (image elements, an unused disable directive, and an admin navigation warning).

## Scope and remaining checks

Used the app's Chromium browser with narrow and desktop responsive layouts; measured widths included 390 and 1028 CSS pixels. Browser viewport overrides were reset. This did not cover Safari/Firefox, real touch devices, full assistive-technology testing, production performance/build behavior, offline/network failure, comment rate-limit exhaustion, multi-post pagination/scaling, or private admin workflows. Only one published article was available, limiting filter diversity.

The development server remains running on port 3000. Existing changes to `app/[lang]/blog/[slug]/opengraph-image.tsx` and the untracked `AGENTS.md` were preserved. Added only this report and its screenshot.
