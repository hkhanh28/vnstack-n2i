# Task 4 — historical interface

Branch: `codex/history-ui`, isolated worktree `vnstack-task4`.
Base: `origin/khoa/redesign`; merged `origin/content/autonomous-museum` cleanly.

- DONE HistoryPage `/histoire` — 3 page tests pass (20 frontend total).
- DONE MilestonePage `/jalon/:id` — 9 page tests pass (29 frontend total).
- TODO ChapterPage `/chapitre/:id`
- TODO ToursPage `/parcours`
- TODO QuizPage `/quiz`
- TODO GlossaryPage `/glossaire`
- TODO VoicesPage `/voix`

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
