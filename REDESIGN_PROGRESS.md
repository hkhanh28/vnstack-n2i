# Codex task 3 — Gardien de mémoire

Branch: `khoa/redesign`, isolated worktree from `origin/main` (61292f6).

## Units
- DONE — 0. Research, explicit FR/EN selection and regression test (lint, 10 tests, build passed).
- DONE — 1. Image-derived accents, sharp peephole reveals, home gallery and rooms (lint, 11 tests, build passed).
- DONE — 2. Exhibit reading layout, lightbox, shareable printable carnet (lint, 13 tests, build passed).
- TODO — 3. Additive accessible floor plan, motion, final interaction checks.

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
