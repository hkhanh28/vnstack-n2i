# AGENTS.md: project rules for AI coding agents

Read this file and API.md fully before doing anything. Re-read them at the start of every session.

## Context
- Team "VNStack": 2 first-year students, building ONE web product during a 16-hour hackathon (Nuit de l'Info 2026, France).
- The humans are beginners. Explain what you did in short, plain language and say exactly how to run and check it.
- The product answers a national subject revealed at 16:39 on the day. Until then, build only the skeleton.
- Judges will open the deployed site. It must always work. A small working feature beats a big broken one.
- Side challenges ("défis") are extra features inside the same product. Keep code modular so features can be added or dropped.

## Structure
- /backend  : Python 3.11+ with FastAPI. Owned by the backend person.
- /frontend : React + Vite (JavaScript). Owned by the frontend person.
- API.md    : the contract between frontend and backend. Do NOT change it yourself. If it must change, stop and tell the human.
- README.md : what the project is and how to run it. Keep it current.

## Ownership rules
1. Only edit files inside your own folder. Never touch the other folder.
2. Shared files (README.md, API.md, AGENTS.md, .gitignore) are edited only when the human asks.
3. Do not rename or move existing files without being asked.

## Code rules
1. Keep it simple. Prefer the standard library and few dependencies. Ask before adding a big dependency.
2. Backend must expose GET /health returning {"status":"ok"} and must enable CORS for http://localhost:5173 and the deployed frontend URL.
3. Backend listens on port 8000. Frontend dev server on 5173. Read the backend URL from an environment variable (VITE_API_URL), never hardcode it.
4. Follow API.md exactly: route names, field names, JSON shapes, error format.
5. Until the real backend exists, the frontend may use mock data with the exact shape from API.md.
6. Write clear error messages. Never leave a blank screen: show a friendly error state in the UI.
7. Accessibility basics: alt text on images, labels on inputs, good contrast, keyboard usable, lang attribute on the page.
8. Keep pages light: compress images, avoid heavy libraries (judges may check eco-design and memory use).

## Secrets
- Never write API keys, tokens or passwords in code, README or commits.
- Keep them in a .env file that is listed in .gitignore. Provide a .env.example with empty values.
- If you notice a secret in a file that will be committed, stop and warn the human.

## Working method
1. Before coding, state your plan in 3-5 bullets. Then implement.
2. After each change, run the project and check it works. Do not claim it works without running it.
3. If something fails twice, stop and show the human the exact error and your best guess at the cause. Do not loop.
4. Make small steps. After each working step, tell the human to commit and push.
5. Never run destructive commands (delete folders, git reset --hard, force push) without the human's explicit OK.
6. Be honest: if you did not test something, say so.

## How to run
- Backend:  cd backend && pip install -r requirements.txt && uvicorn main:app --reload --port 8000
- Frontend: cd frontend && npm install && npm run dev   (open http://localhost:5173)
- Quick check: open http://localhost:8000/health in a browser, expect {"status":"ok"}.

## Git rules for the human (remind them)
- Pull before starting work. Commit and push after each working step, at least every hour.
- Commit messages: one short line saying what changed.
- The main branch must always run. Do not push broken code to main.
