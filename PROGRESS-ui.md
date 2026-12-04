# Task 4 — historical interface

Branch: `codex/history-ui`, isolated worktree `vnstack-task4`.
Base: `origin/khoa/redesign`; merged `origin/content/autonomous-museum` cleanly.

- DONE HistoryPage `/histoire` — 3 page tests pass (20 frontend total).
- DONE MilestonePage `/jalon/:id` — 9 page tests pass (29 frontend total).
- DONE ChapterPage `/chapitre/:id` — 6 page tests pass (35 frontend total).
- DONE ToursPage `/parcours` — 5 page tests pass (40 frontend total).
- DONE QuizPage `/quiz` — 6 page tests pass (46 frontend total).
- DONE GlossaryPage `/glossaire` — 6 page tests pass (52 frontend total).
- DONE VoicesPage `/voix` — 6 page tests pass (58 frontend total).

## Decisions

- Module-level promise cache shares requests, including React StrictMode; rejected requests are evicted so retry works.
- Source files are protected. Missing English fields fall back to visibly identified French text with `lang="fr"`; supplied English fields are used automatically. UI controls are bilingual.
- Source quiz contains twenty boolean questions, not four-choice questions. Present true, false, insufficient evidence and “I do not know”; only the matching boolean earns a point. No invented historical distractors.
- All new styles are scoped to `.history-ui` and use the permitted semantic/room tokens only.
- No changes to backend or protected source data.

## Validation — HistoryPage

- Frontend: 20/20 tests, lint, production build pass; 240.19 kB JS (78.04 kB gzip).
- Backend: 106 tests + 50 subtests pass. Run the existing `.venv-task2` interpreter outside the sandbox (its Windows launcher hangs in sandbox). Remove the inherited `NO_COLOR=1` and use `TERM=xterm-256color` for the terminal colour test. No source changes.
- `python validate_data.py`: 0 errors, 0 warnings.
- Dependency installation used the existing lockfile. Checks use bundled Node 24.22.3. No manifests modified.

## Validation — MilestonePage

- 29/29 frontend tests, lint, build; 106 backend tests + 50 subtests; data validator: all pass.
- Reduced-motion test confirms first-frame bitmap is drawn to a 640×480 canvas, has an accessible image label, and can be switched to/from the animation. Failed photographs retain the textual description.
- Both real and projected ids resolve; unknown ids have a friendly fallback.

## Validation — ChapterPage

- 35/35 frontend tests, lint, build; 106 backend tests + 50 subtests; validator: all pass.
- Illustrated steps link to their milestones. Editorial quote is explicitly attributed. Sticky step progress follows reading and previous/next controls; focus moves to the selected step. Chapter links preserve HashRouter routing.

## Validation — ToursPage

- 40/40 frontend tests, lint, build; 106 backend tests + 50 subtests; validator: all pass.
- Tours show ordering rationale and numbered stops. The player displays one stop at a time, announces its number, supports previous/next/finish/exit, and returns focus to the start button. Projections retain their label in both views.

## Validation — QuizPage

- 46/46 frontend tests, lint, build; 106 backend tests + 50 subtests; validator: all pass.
- Four real radio controls per boolean question. Explanation, expected answer and source links are absent until validation. Scoring is locked after validation; next question receives focus. Final result and restart reset the session. No API calls.

## Validation — GlossaryPage

- 52/52 frontend tests, lint, build; 106 backend tests + 50 subtests; validator: all pass.
- Accent-insensitive live search includes definitions. A–Z navigation retains search/focus and supports direct hash deep links through HashRouter. Each definition links to its sources and associated milestone.

## Validation — VoicesPage

- 58/58 frontend tests, lint, build; 106 backend tests + 50 subtests; validator: all pass.
- Fiction banner precedes all voice cards, including while loading or showing an error. Every card has a Fiction tag and the source attribution.
