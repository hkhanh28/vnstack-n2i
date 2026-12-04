# LIVE CHECK — Block V (verification of the deployed site)

Timestamp: 2026-12-04 05:26:17 CET
Target: main @ 99de00e (deployed to Vercel `vnstack-n2i.vercel.app` and Render `vnstack-api.onrender.com`)
Method: real curl against the public URLs. No keys used.

Result: ALL CHECKS PASSED. All six sections green; the single state-changing POST
ran once as instructed.

---

## 1. Plain-text museum (curl UA)

Every route was fetched with the default curl User-Agent. Every response is plain
text (no HTML tag), UTF-8, and the widest visible line is exactly 80 columns.

| Route | Content-type observed | Max visible width |
|-------|----------------------|-------------------|
| `/`            | plain text            | 80 |
| `/salles`      | plain text            | 80 |
| `/salle/energy`| plain text            | 80 |
| `/expo/solar-skin` | plain text        | 80 |

Width check command: `curl -sS URL | sed -r 's/\x1b\[[0-9;]*m//g' | awk '{print length}' | sort -rn | head -1`

DETAIL of `/` (trimmed):
```
┌──────────────────────────────────────────────────────────────────────────────┐
│                         MUSEUM OF HUMAN ACHIEVEMENTS                         │
│                musée des réussites de l'humanité · 2006–2046                 │
└──────────────────────────────────────────────────────────────────────────────┘
Tout semble s'effacer.
Ce musée garde les inventions et les découvertes de 2006 à 2046.
...
Mémoire du musée : ░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░░  0/36
```
`/salles`, `/salle/energy`, `/expo/solar-skin` all render the framed header, the
room/exhibit listing plain-text, and a `Suivant : curl ...` hint line.

## 2. State change (POST ran once — it changed live state)

```
GET  /memory  (before) → {"count":0,"total":36,"notes":0}
POST /souvenir -d "texte=Bonjour du jury" → "Merci, votre souvenir a rejoint la mémoire du musée.\nSouvenirs partagés : 1"
GET  /memory  (after)  → {"count":0,"total":36,"notes":1}     (notes incremented 0 → 1 ✓)
GET  /memoire          → lists "Souvenirs partagés : 1" and the note "Bonjour du jury"
```

Expected behaviour confirmed: the POST answers `Souvenirs partagés : N`, the second
`/memory` shows `notes` one higher than the first, and `/memoire` lists the note.
`/memory` has a `notes` field (Render is on the current build — NOT stale).

## 3. Timings (cold Render)

`curl -sS -o /dev/null -w '%{time_total}s %{http_code}\n' --max-time 20 URL`

| Route | time_total | HTTP |
|-------|------------|------|
| `/`             | 0.138814s | 200 |
| `/salles`       | 0.167969s | 200 |
| `/salle/energy` | 0.130931s | 200 |

All well under the 10 s ceiling. Render was not asleep, so no retry was needed.

## 4. Browser vs curl on `/`

Browser UA + `Accept: text/html` → returns HTML (Vite SPA):
```
<!doctype html>
<html lang="fr">
  <head><meta charset="UTF-8" ...><title>Le Musée des Réussites de l'Humanité — VNStack</title>
  <script type="module" crossorigin src="/assets/index-CNYvT3NF.js"></script>
```
Default curl UA → plain text (see section 1). Correct dynamic dispatch.

## 5. Copilote (the 3 jury questions of `frontend/src/juryQuestions.js`)

POSTed to `https://vnstack-api.onrender.com/curator/ask`.

Q1 — "Quel objet permet de cuisiner avec la chaleur du soleil ?"
```
{"answer":"...C'est le four du soir (2034, salle Énergie) : son cœur en céramique garde assez de chaleur solaire pour cuire le repas du soir.","confidence":"high","exhibit_ids":["four-du-soir"],"degraded":true}
```
Badge: DEGRADED mode (degraded=true, keyword-fallback answer).

Q2 — "Combien de familles utilisent le four du soir à Fès ?"
```
{"answer":"...Le catalogue ne donne aucun chiffre : il dit seulement que le four du soir (2034, salle Énergie) garde la chaleur du soleil ... Je ne peux pas confirmer le reste.","confidence":"low","exhibit_ids":["four-du-soir"],"degraded":true}
```
Badge: DEGRADED mode. Correctly honest ("aucun chiffre", confidence low).

Q3 (trap) — "Connaissez-vous le téléporteur de Lyon ?"
```
{"answer":"Le musée ne possède pas d'exposition sur un téléporteur de Lyon. Les expositions les plus proches concernent des objets de communication et de transport : le métier à paroles (Neural Loom) ... ou la poignée du train suspendu (maglev-loop) ... Aucun de ces objets ne correspond à un téléporteur.","confidence":"high","exhibit_ids":["neural-loom","maglev-loop"],"degraded":false}
```
Badge: LIVE AI (degraded=false).
REFUSED TO INVENT ✓ — the guide explicitly states the museum has no "téléporteur
de Lyon" and steers to the closest real exhibits instead of fabricating one.

## 6. MCP

`cd backend && python -m pytest -q tests/test_mcp_stdio_client.py`

```
........                                                                    [100%]
8 passed in 8.40s
```

---

## Summary

| Check | Result |
|-------|--------|
| 1. Plain-text (curl UA, UTF-8, ≤80 cols) | PASS (4/4 routes, width exactly 80) |
| 2. State change (POST once, notes++) | PASS (notes 0→1; /memoire lists the note) |
| 3. Timings < 10 s | PASS (0.13–0.17 s) |
| 4. Browser→HTML, curl→text | PASS |
| 5. Copilote 3 questions + trap refusal | PASS |
| 6. MCP stdio client | PASS (8 passed) |

No code changes were required: nothing failed, and nothing bigger was found.
```
