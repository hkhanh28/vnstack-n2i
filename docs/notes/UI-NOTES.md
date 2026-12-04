# Integration notes

Protected data differs from the task specification:

- `chapters`, `parcours`, `quiz`, `glossaire`, `temoignages` have no `_en` fields. `falc`, `image_caption`, and projection `editorial_note` also lack English twins. The interface uses English when supplied and identifies French fallbacks. Completing translations requires changes to `frontend/public/data/*` by its owner.
- `quiz.json` has boolean answers with no four-choice options. Four response controls are provided without manufacturing factual options: true / false / insufficient evidence / I do not know. The latter two score zero.
- Chapters and tours do not contain simplified or kids fields. Reading preferences apply wherever these fields exist; no certification is claimed.

The existing shell's French navigation labels and legacy pages remain outside this task's edit boundary. Only one Histoire link and new imports/routes will be added to App.jsx.
