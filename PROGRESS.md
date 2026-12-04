# Autonomous content run

Started 2026-12-03 at 21:53 Paris. Resume at the first TODO; preserve all DONE work.
Scope: public JSON content, the root validator, and the documentation requested in gpt-autonomous-run.md.

- DONE U01 — Added validate_data.py, manifest.json, and ten licensed, visually inspected image records in frontend/public/data; partial check: zero errors.
- DONE U02 — Ten bilingual historical records (2006–2010) in milestones.json; sources, all registers, image captions and rights; zero partial validation errors.
- DONE U03 — Ten further records (2011–2014), bringing milestones.json to 20; 26 inspected images; zero partial validation errors.
- DONE U04 — Ten records (2015–2017), bringing milestones.json to 30; dates of detection/publication and landing/reflight distinguished; zero partial validation errors.
- DONE U05 — Ten records (2018–2020), bringing milestones.json to 40; distinct cost definitions and regulatory decisions; zero partial validation errors.
- DONE U06 — Ten records (2020–2022), bringing milestones.json to 50; zero partial validation errors after shortening three English sentences.
- DONE U07 — Ten records (2023–2026) complete the 60-record history collection; every year covered; zero partial validation errors.
- DONE U08 — Documentary chapter pandemic-night in chapters.json: ten illustrated, sourced steps and an explicitly editorial pull quote; length and editorial checks passed.
- DONE U09 — seeing-invisible: ten illustrated, sourced steps and editorial pull quote; 800–1200-word and sentence checks passed.
- DONE U10 — leaving-earth: ten sourced illustrated steps, 800–1200 narrative words; all editorial checks passed.
- DONE U11 — repairing-life: ten illustrated, sourced steps and editorial pull quote; length and editorial checks passed after shortening one sentence.
- DONE U12 — climate-years completes five chapters, each with ten illustrated sourced steps and 800–1200 narrative words; zero partial validation errors.
- DONE U13 — future.json: 25 bilingual conditional projections (2027–2046), all registers, explicit fiction labels, verified=false and image_lost=true; zero partial validation errors.
- DONE U14 — glossaire.json has 40 sourced definitions; temoignages.json has 12 first-person literary voices, each explicitly fictional; zero partial validation errors.
- DONE U15 — parcours.json has three tours of eight distinct objects with ordering reasons; quiz.json has twenty explained sourced answers; full release validation: zero errors and warnings.
- DONE U16 — Full validator passes; 39 images inspected, 11 illustrations improved, production build passed, nine resources served with HTTP 200; link report: 180/193 resolved, 13 publisher/network failures, zero image failures.
- DONE U17 — Added root judging-notes.md and a11y-report.md; documented the observed skip-link routing defect, static-only integration status and untested accessibility areas.
- DONE U18 — Final close reading and release checks completed; all deliverables committed and pushed on content/autonomous-museum. No changes to protected application code.

## Decisions

- 2026-12-03: No existing ledger or autonomous public/data content was found. Existing backend catalogue is a separate fictional collection.
- 2026-12-03: Add content under frontend/public/data without modifying backend, frontend/src, workflows, API.md or other people's changes.
- 2026-12-03: These JSON files are deliverable static resources. Existing React/API code does not consume them; no UI integration will be claimed.
- 2026-12-03: Historical coverage stops at verified events available by 3 December 2026; no future announcement is treated as history.
- 2026-12-03: Initial git fetch failed because sandbox DNS could not resolve github.com. Retry through authorized network escalation before pushing.
- 2026-12-03: Escalated fetch succeeded. Local main and origin/main diverge; use isolated worktree vnstack-content on content/autonomous-museum from origin/main (61292f6).
- 2026-12-03: Wikimedia metadata and downloaded thumbnails were inspected individually. Reused contextual images must carry a caption; never suggest they document a different experiment.
- 2026-12-03: Audio timing uses 120 French / 135 English words per minute; these are text estimates, not measured recordings.
- 2026-12-03: Simplified French is an editorial draft, not certified FALC; review by the intended readers remains necessary.
- 2026-12-04: Projection FALC uses short conditional sentences, prioritising the explicit future-fiction rule over the general present-tense instruction. Projection audio invites inspection of the empty image position, not an invented photograph.

## Verification log

- Initial inventory: local main has unrelated edits to frontend/src/App.jsx and styles.css, plus untracked backend curl files. Leave them untouched and unstaged.
- U01: python validate_data.py --partial, python -m py_compile validate_data.py, git diff --check all passed. Full release check deliberately requires all packages.
- U02: 21 image records individually viewed; NIH credit expanded to National Eye Institute. Validator negative probes reject malformed JSON, duplicate keys, missing fields, missing image credits, banned words and incomplete totals. No frontend/src or backend edits.
- U01 pushed successfully as 3f89816 to origin/content/autonomous-museum.
- U02 pushed as a7e1668. U03 distinguishes US survey populations, 2012 laboratory CRISPR from treatment, and Rosetta arrival from Philae landing; captions date later diagrams explicitly.
- U03 pushed as 4fbbf5b. An automatic publication review initially rejected a combined commit/push command. Verified the existing remote and the explicit push instruction at work-order lines 40 and 190; reviewed retry succeeded.
- U10 commit f52cb2c inadvertently included the draft U11 chapter with one sentence over 25 words because a PowerShell command continued after validation failed. Corrected immediately; subsequent validation/commit commands explicitly stop on nonzero exit codes. Current partial validation has zero errors.
- U16: Five chapters contain 966, 950, 971, 981 and 1002 narrative words. All have ten steps, an editorial quote, and sources and credited images per step.
- U16: Removed two unavailable supplementary URLs and replaced four directly unavailable FDA links with primary government publications. The final source-audit.json records 193 URL checks, with 180 resolved and 13 unresolved. These are publisher HTTP 403 responses or a network timeout, not unresolved image rights.
- U16: Frontend dependency installation used the bundled pnpm runtime and a temporary import of the existing npm lock. Removed the generated pnpm lock; package.json and package-lock.json remain unchanged.
- U16: Vite production build succeeded. An isolated headless Edge check served all nine principal resources as JSON with expected counts. The first sandboxed browser attempt could not reach the preview; aligned network contexts and reran successfully.
- U17: Keyboard probe confirmed first Tab reaches the skip link, then Enter changes the hash to #main, displays Page introuvable and leaves focus on BODY. No frontend/src fix is permitted by the work order, so the report gives the reproduction and required correction.
- U18: Final release validation returned zero errors and zero warnings. Rebuilt production successfully after the last content commit; git diff --check passed. Branch content/autonomous-museum contains only the requested public data, validator and documentation. Preview and isolated browser helper stopped.
- Handoff, 2026-12-04 at 00:53 Paris: content is ready for integration. The current React catalogue still uses its existing API; source-audit.json preserves the thirteen unresolved publisher/network checks. No accessibility certification is claimed.
