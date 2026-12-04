# Codex task 3 — Gardien de mémoire

Branch: `khoa/redesign`, isolated worktree from `origin/main` (61292f6).

## Units
- DONE — 0. Research, explicit FR/EN selection and regression test (lint, 10 tests, build passed).
- DONE — 1. Image-derived accents, sharp peephole reveals, home gallery and rooms (lint, 11 tests, build passed).
- DONE — 2. Exhibit reading layout, lightbox, shareable printable carnet (lint, 13 tests, build passed).
- DONE — 3. Additive accessible floor plan, motion, final interaction checks (lint, 17 tests, build passed).

## Research
1. [Louvre](https://www.louvre.fr/): image-led exhibition entry and concise visit navigation → a room-cover hero with a short invitation.
2. [Rijksmuseum](https://www.rijksmuseum.nl/en): separate Collection and Stories entry points → immediate object browsing beside deeper narratives.
3. [Van Gogh collection](https://www.vangoghmuseum.nl/en/collection?Q=La+Berceuse): dense object entries with names and dates → a continuous horizontal wall with legible plaques.
4. [MIT Museum](https://mitmuseum.mit.edu/): homepage fetch blocked; [MIT's exhibition description](https://arts.mit.edu/exhibitions/) emphasizes interactive looking → interpret that invitation as a sharp geometric peephole, as specified by the brief.
5. [British Museum gallery](https://islamicworld.britishmuseum.org/collection/): thematic rooms, chronological objects and material metadata → distinct room identities and exhibit-specific colour accents.
6. [Guggenheim Bilbao](https://www.guggenheim-bilbao.eus/en): prominent collection/exhibition and routes navigation → large room entries and a second map-based way to visit; restrained hover zoom is our interpretation.
7. [Cooper Hewitt](https://www.cooperhewitt.org/): concise exhibition-led entry points → compact object invitations; the personal Shoebox-inspired carnet is adopted from the task brief, not verified as a current homepage feature.
8. [V&A](https://www.vam.ac.uk/): explicit display/exhibition status, dates and locations → textual memory status and a structured metadata card.
9. [Google Arts & Culture](https://artsandculture.google.com/explore?hl=en): exploration by time and colour → a 41-year frieze and an object-driven ambient palette.
10. [Rijksmuseum](https://www.rijksmuseum.nl/en) and [V&A](https://www.vam.ac.uk/): clear language/accessibility entrances → persistent FR/EN, plain `/salles`, visible keyboard focus; scroll/hover animation details are original implementations of the brief, not claims about fetched pages.

## Decisions and evidence
- Preserve the dirty original checkout. Use current remote main rather than the stale local main; no backend/content/middleware edits.
- Keep HashRouter and all existing routes: share links therefore use `/#/carnet?ids=a,b` (the deployable form of `/carnet?ids=a,b`).
- Read backend/i18n.py: explicit lang wins, weighted Accept-Language follows, French is fallback. Existing fetchJson sent no lang; an English browser can correctly receive English. Fix the frontend selection, not the backend.
- Read/fetch attempts were made for all nine requested museums. Some homepages are blocked or return only a script shell; the lines above distinguish accessible evidence from design interpretation.

## Validation
Unit 0: ESLint passed; Vitest 10/10 passed; Vite build passed (216.97 kB JS with the in-progress visual unit). Node v24.22.3 runs checks; a portable npm was used only for locked dependency installation. No dependency manifest changes.

Unit 1: ESLint passed; Vitest 11/11 passed including persistent reveal and readable links; Vite build passed, 216.98 kB raw JS / 70.68 kB gzip. Live browser verification follows with the final map unit.

Unit 2: fixed the single lint warning found during development; ESLint then passed, Vitest 13/13 passed (shared links cannot overwrite personal saves; clipboard fallback; modal Tab/Escape/focus return), Vite build passed, 220.05 kB JS. Native dialog provides background inertness; shared notebooks do not invent save dates.

Unit 3: ESLint passed; Vitest 17/17 passed across 8 files; production build passed. Added regressions for superseded native transitions and direct hash navigation that retains a history key. Final JS is below 300 kB (about 228 kB raw, 74 kB gzip). No dependencies were added to either manifest.

### Browser checks
- Real FastAPI API and Vite preview return HTTP 200 / health ok. Edge desktop and 390×844 mobile were exercised.
- Home contains 36 object tiles and 41 year stops. Loaded photographs use saturation only, never blur; sampled accent observed as hsl(29 49% 72%). Keyboard arrows moved the row from ~5px to ~401px.
- Reveal persists and updates the memory meter. The frieze's keyboard path opens its preview and focuses the exhibit link.
- Map touch choice and keyboard movement open the correct room link; room corridor has 6 objects. Mobile corridor becomes block/masonry with no horizontal document overflow.
- Explicit EN gives “An Alphabet in Clay”; FR gives “L’alphabet de terre”. Image remains loaded at opacity 1 after switching. Real API probes also confirmed English Accept-Language without lang, explicit French over English headers, and explicit English over French headers.
- Native lightbox opens modally; Escape closes it and restores focus to the hero. Exhibit hero title overlays the image; reading layout has separate fragment, story and metadata columns.
- Personal carnet held 1 object. Opening a shared 2-object carnet did not change it. Copy fallback displays immediately, including when clipboard permission has not resolved.
- Plain `/salles` contains 36 links and zero images. Rapid navigation and direct hash URL changes both resolve to the latest destination. No console errors/warnings were present on the final inspected pages.
- Core text contrast checked: body 16.22:1; muted 9.28:1; plaque 10.14:1; paper label 6.32:1; darkest room accent 5.27:1. This is a palette check, not a claim of a complete assistive-technology audit.
- Reduced motion was checked through mocked matchMedia tests and stylesheet review; browser/OS reduced-motion emulation and a physical print preview were not performed. Print rules, focus rings, language regions and image dimensions are implemented.

### Review routes
The existing HashRouter is retained. Local preview: `http://localhost:5173/`.
- `/#/` — prologue on first visit, hero, objects, six rooms, carnet entry.
- `/#/?section=frise` — direct entry to the 2006–2046 frieze.
- `/#/room/energy` — corridor (also health, space, society, nature, culture).
- `/#/exhibit/alphabet-de-terre` — story, marginal fragment, save, zoom, neighbours.
- `/#/carnet` and `/#/carnet?ids=alphabet-de-terre,solar-skin` — personal/shared notebooks.
- `/#/plan`, `/#/salles`, `/#/tour` — map, image-free catalogue and guided tour.

### Scope verification
`git diff --check` passed. Only `frontend/src/**` and this progress file changed. Backend, .github, public data/i18n, middleware, API.md and ChatWidget.jsx are unchanged. The entire HowItWorksPage function was compared against origin/main and is unchanged. The original dirty checkout remains intact. Every unit was committed and pushed on `khoa/redesign`; main was not changed.
