# API.md: contract between frontend and backend

Both AI agents must follow this file exactly. Only the team leader edits it.
Replace the EXAMPLE routes below with the real ones once the subject is known (after 16:39).

## Basics
- Base URL in development: http://localhost:8000
- Base URL in production: set by the VITE_API_URL environment variable in the frontend.
- Format: JSON in, JSON out. Header: Content-Type: application/json
- Field names use snake_case.
- CORS must allow http://localhost:5173 and the deployed frontend URL.

## Error format (all routes)
HTTP status 4xx or 5xx with body:
{ "error": "short human readable message" }

## GET /health
Check that the server is alive.
Response 200: { "status": "ok" }

## EXAMPLE: GET /questions
Return the list of quiz questions.
Response 200:
[
  { "id": 1, "text": "Example question?", "answers": ["A", "B", "C"] }
]

## EXAMPLE: POST /score
Save a player's score.
Request body: { "player": "name", "points": 12 }
Response 200: { "saved": true, "rank": 3 }
Response 400: { "error": "points must be a number" }

## Special route (side challenge "curl-moi ça")
- GET / must return normal HTML for browsers.
- If the request comes from curl (User-Agent contains "curl" or Accept does not include text/html), return text/plain; charset=utf-8, plain text wrapped at 80 columns, with the same content as the site.
- To be confirmed after 16:39, once the challenge text is fully visible.

## Change log
- v0: initial skeleton (health + examples).
