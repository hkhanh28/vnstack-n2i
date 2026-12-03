# API.md: contract between frontend and backend
Both AI agents must follow this file exactly. Only the team leader edits it.

## Basics
- Dev base URL: http://localhost:8000. Production: VITE_API_URL in the frontend.
- JSON in, JSON out, snake_case. CORS: http://localhost:5173 and the deployed frontend URL.
- Error format (4xx/5xx): { "error": "short human readable message" }

## GET /health  ->  { "status": "ok" }

## GET /rooms
Response 200: [ { "id": "energy", "name": "Energy", "description": "...", "exhibit_count": 6 } ]

## GET /exhibits?query=&room=
Optional filters: query (text search in name and description), room (room id).
Response 200: [ { "id": "solar-skin", "name": "...", "year": 2031, "room": "energy", "summary": "...", "image": "/img/solar-skin.svg" } ]

## GET /exhibits/{id}
Response 200: the exhibit above plus "story" (long text), "inventor" (string), "impact" (string).
Response 404: { "error": "exhibit not found" }

## POST /curator/ask   (AI guide, server-side key only)
Request: { "question": "string" }
Response 200: { "answer": "string", "confidence": "high|medium|low", "exhibit_ids": ["solar-skin"], "degraded": false }
If the AI is down or too slow: still 200 with "degraded": true and an answer built from simple keyword search over exhibits (no AI).
The answer must admit uncertainty when the museum has no matching exhibit.

## POST /collection
Request: { "session_id": "string", "exhibit_id": "string" }
Response 200: { "saved": true, "count": 4 }
## GET /collection/{session_id}  ->  { "exhibit_ids": ["..."], "tokens": 12 }

## GET /wheel/spin?session_id=...   (casino mechanic: "Wheel of Time")
Response 200: { "year": 2031, "exhibit_id": "solar-skin", "tokens_won": 3, "tokens_total": 15 }

## GET /quiz/next  ->  { "id": "q1", "statement": "string", "exhibit_id": "..." }
## POST /quiz/answer  { "id": "q1", "answer": true }  ->  { "correct": false, "explanation": "string", "tokens_won": 0 }

## Special route (curl-moi ca)
- GET / returns HTML for browsers.
- If User-Agent contains "curl" or Accept lacks text/html: return text/plain; charset=utf-8, wrapped at 80 columns: museum map.

## MCP server (defi "IA qu'a demander")
Separate module /backend/mcp_server.py. Tools: search_exhibits(query, room?), get_exhibit(id), list_rooms(), add_to_collection(session_id, exhibit_id), ask_curator(question).

## Change log
- v0: initial skeleton (health + examples).
- v1: museum routes.
