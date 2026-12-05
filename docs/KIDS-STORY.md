# Eddie's story

Open `/#/histoires`. The header links to Eddie's stories in both adult and kids registers. All twelve chapters are available immediately. The optional chapter-of-the-day suggestion never expires a souvenir or blocks another chapter.

## Content and reading

The single content source is `backend/data/story.json`, imported into the frontend bundle. French and English share chapter IDs, years, room IDs and source references. Each passage contains 60–90 words, with sentences no longer than twelve whitespace-separated words. Six historical chapters use the existing `frontend/public/data/milestones.json`; six future chapters explicitly describe invented exhibits from `backend/data/exhibits.json`.

The reader has original inline SVG scenes, larger text, a progress bar and a permanent twelve-sticker album. Completing every chapter adds the Memory Keeper badge and one brief confetti effect. Reduced motion removes that animation. All story styling uses existing museum CSS variables, including parchment surfaces and navy text.

Progress, selected chapter, text size and the sound setting live in `vnstack.story`. Reads and writes tolerate malformed or blocked local storage; a session-only message explains when persistence is unavailable. The story itself needs no API request. This bundles the text for reading after the application has loaded; it does not add a service worker to install the whole museum offline.

## Storytelling voice and sound

The existing `VoiceGuide` accepts `mode="storyteller"`; exhibit narration keeps its existing behavior. Story mode offers explicit read/pause/resume/stop controls, a static highlight on the current sentence and a 250ms pause between sentences. Kids register uses rate 0.85 and pitch 1.1. The selected site language chooses fr-FR or en-GB, preferring installed local voices. Changing chapter, language or register stops the current reading and invalidates queued callbacks.

No narration starts automatically. If speech synthesis or a matching voice is unavailable, the full passage remains visible and the read control is disabled; later voice discovery can enable it. Installed local voices can work without a network connection. Availability depends on the device.

Page-turn and souvenir chimes use Web Audio only. They are muted for a fresh reader and start only on a reader action after the visible sound toggle is enabled. No audio files, third-party illustrations, tracking or accounts are added.

## Verification

Use the project's Python environment and a Node version supported by the locked dependencies (Node 24 was used locally). Run the gate from the repository:

```text
cd backend
python -m pytest -q
cd ../frontend
npm ci
npm test -- --run
npm run lint
npm run build
npm test -- --coverage --coverage.provider=v8 --coverage.reporter=lcov
```

On Windows, stop a running Vite preview before `npm ci`, since its esbuild process can hold installed executable files open.

The automated checks cover bilingual IDs and lengths, source and room references, routing, language and register changes, local progress across remounts, blocked storage, all twelve souvenirs, reduced motion, explicit sound opt-in, mocked speech synthesis, sentence timing/highlighting, pause/resume during a gap, cancellation, stale callbacks and unavailable voices. Existing exhibit voice tests remain in the full suite.

Manual browser checks include French/English reading, chapter selection, collecting a souvenir, 390px and 1280px viewports, 20px passage text and parchment reader backgrounds. On the production build, keyboard-triggered English read/pause/resume/stop updated the actual browser speech controls and sentence highlight. Keyboard chapter changes retained focus on the navigation control. The optional mini quiz is outside this version; each chapter keeps its open-ended closing question.

The follow-up review added three regression cases for reading again after pause followed by stop, a new chapter or a language change. The [Web Speech specification](https://webaudio.github.io/web-speech-api/#speechsynthesis-methods) states that canceling speech leaves the engine's paused state unchanged. Storyteller cleanup now resumes the empty queue after canceling, allowing the next explicit reading to start without autoplaying another utterance.

Final local gate (5 December 2026): 273 backend tests plus 50 subtests; 350 frontend tests. The full frontend line coverage is above 96%, with 100% line coverage for the story modules. The generated `frontend/coverage/lcov.info` records the detailed metrics and remains ignored by Git.

## Git milestones

The feature was rebased onto `origin/main` at `99de00e` before React work. The previously published content commit was retained through a feature-branch merge, allowing normal fast-forward pushes after the rebase. The reading page milestone is `7f3b7e6`. Subsequent storyteller work is committed separately on `gpt/kids-story`.
