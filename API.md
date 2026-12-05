# API.md: contract between frontend and backend
Both AI agents must follow this file exactly. Only the team leader edits it.

## Basics
- Dev base URL: http://localhost:8000. Production: VITE_API_URL in the frontend.
- JSON in, JSON out, snake_case. CORS (GET and POST only, no credentials):
  http://localhost:5173 (or CORS_ORIGINS), https://vnstack-n2i.vercel.app and this
  Vercel team's preview builds, vnstack-n2i-<hash>-vnstack-n2i.vercel.app and
  vnstack-n2i-git-<branch>-vnstack-n2i.vercel.app.
- Error format (4xx/5xx): { "error": "short human readable message" }. This
  also covers the framework's own errors: unknown route 404, wrong method 405
  (with an Allow header), unreadable JSON body 400, invalid fields 422.
- Images: the API "image" field is contract-only ("/img/<id>.svg"); the real files
  are served by the frontend by convention at /exhibits/<id>.webp (plus
  /rooms/<room>.webp and /hero.webp). The frontend falls back to a gradient
  + glyph when a file is missing. Never rely on the "image" URL.
- Language: every content route accepts `?lang=en` (or `fr`) and the
  Accept-Language header. Localized fields (name_en, summary_en, story_en,
  impact_en, fragment_en, description_en, audio_en, kids_en,
  description_longue_en) are always present; when lang=en the public fields
  (name, summary, story, impact, fragment, description, audio, kids,
  description_longue) are swapped to their English values.

## GET /health  ->  { "status": "ok" }   (HEAD /health and HEAD / answer 200 for uptime probes)

## GET /rooms
Response 200: [ { "id": "energy", "name": "Energy", "description": "...", "name_en": "Energy", "description_en": "...", "exhibit_count": 6 } ]

## GET /exhibits?query=&room=&lang=
Optional filters: query (ranked search over name, summary, story, impact,
inventor — supports years "2006-2010", typos, English terms), room (room id).
Response 200: [ { "id": "solar-skin", "name": "...", "year": 2031, "room": "energy", "summary": "...", "image": "/img/solar-skin.svg", "fragment": "...", "name_en": "...", "summary_en": "...", "story_en": "...", "impact_en": "...", "fragment_en": "..." } ]
Response 404: { "error": "room not found" } (unknown room)

## GET /exhibits/{id}?lang=
Response 200: the exhibit above plus "story", "inventor", "impact" and
"annotations": [ { "text": "string", "term": "glossary-id|null" } ] (the story
split into segments; segments whose "term" is a glossary id should render with
a tooltip).
Response 404: { "error": "exhibit not found" }

## GET /exhibits/{id}/related
Response 200: [ { "exhibit_id": "fusion-pebble", "reason": "même salle" } ] (up to 3)
Response 404: { "error": "exhibit not found" }

## GET /timeline?lang=
Response 200: { "years": [ { "year": 2006, "exhibits": [ card, ... ] } ], "gaps": [[2012, 2013]], "span": [2006, 2046] }

## Exports
- GET /exhibits.csv  ->  text/csv, attachment (header + 36 rows)
- GET /feed.xml      ->  application/rss+xml
- GET /sitemap.xml   ->  application/xml (root URL; hash-routed site)
- GET /exhibits/{id}.json-ld  ->  application/ld+json (schema.org CreativeWork)

## POST /curator/ask   (AI guide, server-side key only)
Request: { "question": "string" }
Response 200: { "answer": "string", "confidence": "high|medium|low", "exhibit_ids": ["solar-skin"], "degraded": false }
If the AI is down or too slow: still 200 with "degraded": true and an answer
voiced by backend/data/fallback_answers.json (degraded_notice, no_match,
per-room narration) over the keyword search results.
The answer must admit uncertainty when the museum has no matching exhibit.
Optional request fields: "register": "kids"|"adult", "lang": "fr"|"en".
Past the per-IP rate (10/min; the IP is the last X-Forwarded-For entry, set by
Render's proxy, else the socket address) or the daily cap (300), the answer is degraded
(200), not a 429.

## GET /api/ai/status
Response 200: { "calls_today": 0, "daily_cap": 300, "rate_per_min": 10, "model": "..." }
Usage counters for the AI guide, shown on the "How it works" page. Never any key.

## Collections
The site keeps each visitor's scrapbook in the browser (no account, no
server state). Server-side collections exist only for AI visitors, through
the MCP tools add_to_collection and get_collection (see below).

## GET /wheel/spin?session_id=...   (casino mechanic: "Wheel of Time")
Response 200: { "year": 2031, "exhibit_id": "solar-skin", "tokens_won": 3, "tokens_total": 15,
  "streak": 1, "jackpot": false, "mise": 4, "mise_budget": 16,
  "ai_comment": "string", "ai_comment_degraded": true }
streak = same year spun in a row; jackpot (streak >= 2) adds "jackpot_message";
mise = spins used this hour (this one included), mise_budget = spins left;
ai_comment = the guide's one-line comment (degraded text when the AI is off).
Per-session limit: 20 spins/hour -> 429 { "error": "spin limit reached" }.
Missing session_id -> 422 { "error": "invalid request" }.

## GET /quiz/next?lang=
Response 200: { "id": "q1", "statement": "string", "exhibit_id": "..." }
Stateless: each call returns a random question, so questions can repeat.
Response 404: { "error": "no questions left" } only if the quiz data is empty.
## POST /quiz/answer  { "id": "q1", "answer": true }?lang=
Response 200: { "correct": false, "explanation": "string", "tokens_won": 0 }
Response 404: { "error": "question not found" }
"answer" must be a JSON boolean; "yes", 1 or "true" -> 422 { "error": "invalid request" }.

## Special route (curl-moi ca)
- GET / returns HTML for browsers.
- If User-Agent matches (curl|wget|httpie) or Accept lacks text/html: return
  text/plain; charset=utf-8, 80 visible columns (ANSI = zero width), museum
  screens. Colours on by default, off with ?nocolor=1. Width 80 by default,
  ?width=1 to 500, drawn at 60 columns at least (other values: 400 JSON error).
- Terminal screens (always text/plain, every client): GET /salles, /salle/{id},
  /expo/{id}, /memoire; POST /souvenir (form expo=<id>, 30/min/IP, 429 when
  over); GET /memory -> JSON { "count": N, "total": 36, "notes": M } (M = free-text
  souvenirs left with POST /souvenir texte=...). Kept in memory: a restart
  starts from zero; the last 200 notes are kept and /memoire shows the latest 10.
- Unknown path with a terminal User-Agent (curl|wget|httpie): 404 text/plain
  that points to / and /salles. Other clients get the JSON error.
- The "Suivant : curl ..." hints print the address the visitor used: the site
  origin sent by the Vercel middleware in X-Museum-Origin (only this team's
  vercel.app origins are trusted), else this API's own address, in https when
  X-Forwarded-Proto is https.
- On the site (Vercel), frontend/middleware.js forwards /, /salles, /salle/*,
  /expo/*, /souvenir, /memoire, /memory, /rooms, /exhibits and /exhibits/* to
  this API for terminal clients. Files with an extension (images, alts.json)
  and link-preview bots stay on the static site. A cold API answers in under
  8 s with a 503 text/plain "try again" message.

## MCP server (defi "IA qu'a demander")
Separate module /backend/mcp_server.py. Tools: search_exhibits(query, room?), get_exhibit(id), list_rooms(), add_to_collection(session_id, exhibit_id), get_collection(session_id), ask_curator(question).

## Change log
- v0: initial skeleton (health + examples).
- v1: museum routes.
- v2: search (ranked), related, timeline, exports (csv/rss/sitemap/json-ld),
  wheel, quiz, i18n (?lang= / Accept-Language), story annotations, degraded
  replies from fallback_answers.json, images by convention (frontend).
