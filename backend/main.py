"""VNStack backend — Museum of the Future (FastAPI).

Read-only museum API (GET /health, /rooms, /exhibits, /exhibits/{id}),
the AI curator POST /curator/ask, and the "curl-moi ça" terminal screens
(GET /, /salles, /salle/{id}, /expo/{id}, /memoire, /memory,
POST /souvenir). See API.md for the contract.

Run:  cd backend && pip install -r requirements.txt && uvicorn main:app --reload --port 8000
"""
from __future__ import annotations

import os
from typing import Any, Optional

from fastapi import FastAPI, Form, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse
from pydantic import BaseModel, Field

import ai_client
import curl_text
import memoire
import store

# --------------------------------------------------------------------------- #
# App + CORS (AGENTS.md: allow http://localhost:5173 and the deployed URL)
# --------------------------------------------------------------------------- #

def _load_origins() -> list[str]:
    raw = os.environ.get("CORS_ORIGINS", "http://localhost:5173")
    return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]


app = FastAPI(title="VNStack Museum of the Future", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_load_origins(),
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# Contract: every 4xx/5xx body is { "error": "short human readable message" }
@app.exception_handler(HTTPException)
async def http_exception_handler(request: Request, exc: HTTPException) -> JSONResponse:
    return JSONResponse(status_code=exc.status_code, content={"error": str(exc.detail)})


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"error": "invalid request"})


# --------------------------------------------------------------------------- #
# Step 1: read-only museum routes
# --------------------------------------------------------------------------- #

@app.get("/health")
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/rooms")
def rooms() -> list[dict[str, Any]]:
    return store.list_rooms()


@app.get("/exhibits")
def exhibits(
    query: Optional[str] = Query(default=None),
    room: Optional[str] = Query(default=None),
) -> list[dict[str, Any]]:
    if room is not None and room not in store.ROOMS:
        raise HTTPException(status_code=404, detail="room not found")
    return store.search_exhibits(query=query, room=room)


@app.get("/exhibits/{exhibit_id}")
def exhibit_detail(exhibit_id: str) -> dict[str, Any]:
    ex = store.get_exhibit(exhibit_id)
    if ex is None:
        raise HTTPException(status_code=404, detail="exhibit not found")
    return ex


# --------------------------------------------------------------------------- #
# POST /curator/ask — AI guide "Copilote" (server-side key only)
# --------------------------------------------------------------------------- #

class CuratorRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=500)


@app.post("/curator/ask")
async def curator_ask(req: CuratorRequest, request: Request) -> dict[str, Any]:
    client_ip = request.client.host if request.client else "unknown"
    return await ai_client.curator_answer(req.question, client_ip)


# --------------------------------------------------------------------------- #
# Not implemented yet — return 501 per step-1 scope (built in later steps)
# --------------------------------------------------------------------------- #

@app.post("/collection")
def collection_add() -> None:
    raise HTTPException(status_code=501, detail="not implemented")


@app.get("/collection/{session_id}")
def collection_get(session_id: str) -> None:
    raise HTTPException(status_code=501, detail="not implemented")


@app.get("/wheel/spin")
def wheel_spin() -> None:
    raise HTTPException(status_code=501, detail="not implemented")


@app.get("/quiz/next")
def quiz_next() -> None:
    raise HTTPException(status_code=501, detail="not implemented")


@app.post("/quiz/answer")
def quiz_answer() -> None:
    raise HTTPException(status_code=501, detail="not implemented")


# --------------------------------------------------------------------------- #
# "curl-moi ça": terminal screens (always text/plain for every client)
# --------------------------------------------------------------------------- #

def _terminal_color(request: Request) -> bool:
    """Colours on, unless ?nocolor=1 or the environment has no TTY support."""
    if "nocolor" in request.query_params:
        return False
    if os.environ.get("NO_COLOR") or os.environ.get("TERM") == "dumb":
        return False
    return True


def _base_url(request: Request) -> str:
    return str(request.base_url).rstrip("/")


@app.get("/", include_in_schema=False)
def root(request: Request):
    ua = request.headers.get("user-agent", "")
    accept = request.headers.get("accept", "")
    if curl_text.is_curl_request(ua, accept):
        body = curl_text.render_museum_text(
            store.list_rooms(),
            store.search_exhibits(),
            width=80,
            color=_terminal_color(request),
            memory_saved=memoire.total(),
            memory_total=len(store.EXHIBITS),
            base_url=_base_url(request),
        )
        return PlainTextResponse(body, media_type="text/plain; charset=utf-8")
    return HTMLResponse(
        """<!doctype html>
<html lang="en"><head><meta charset="utf-8"><title>Museum of the Future — VNStack</title>
<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:3rem auto;padding:0 1rem;line-height:1.6}
h1{color:#0b5}a{color:#07c}</style></head>
<body><h1>Museum of the Future</h1>
<p>Welcome to the <b>Wheel of Time</b> — an interactive museum of the future (VNStack, Nuit de l'Info 2026).</p>
<p>API: <a href="/rooms">/rooms</a> · <a href="/exhibits">/exhibits</a> ·
<a href="/exhibits/solar-skin">/exhibits/solar-skin</a> · <a href="/docs">/docs</a></p>
</body></html>"""
    )


@app.get("/salles", include_in_schema=False)
def salles_screen(request: Request) -> PlainTextResponse:
    body = curl_text.render_salles(
        store.list_rooms(),
        width=80,
        color=_terminal_color(request),
        base_url=_base_url(request),
    )
    return PlainTextResponse(body, media_type="text/plain; charset=utf-8")


@app.get("/salle/{room_id}", include_in_schema=False)
def salle_screen(room_id: str, request: Request) -> PlainTextResponse:
    room = store.ROOMS.get(room_id)
    if room is None:
        return PlainTextResponse(
            f"Salle inconnue : {room_id}. Consultez /salles pour la liste des salles.",
            status_code=404, media_type="text/plain; charset=utf-8",
        )
    body = curl_text.render_salle(
        room,
        store.search_exhibits(room=room_id),
        width=80,
        color=_terminal_color(request),
        base_url=_base_url(request),
    )
    return PlainTextResponse(body, media_type="text/plain; charset=utf-8")


@app.get("/expo/{exhibit_id}", include_in_schema=False)
def expo_screen(exhibit_id: str, request: Request) -> PlainTextResponse:
    ex = store.get_exhibit(exhibit_id)
    if ex is None:
        return PlainTextResponse(
            f"Exposition inconnue : {exhibit_id}. Consultez /salles pour la liste.",
            status_code=404, media_type="text/plain; charset=utf-8",
        )
    room = store.ROOMS.get(ex["room"], {"name": ex["room"]})
    siblings = store.search_exhibits(room=ex["room"])
    index = next((i for i, e in enumerate(siblings) if e["id"] == exhibit_id), -1)
    next_id = siblings[index + 1]["id"] if index >= 0 and index + 1 < len(siblings) else ""
    body = curl_text.render_expo(
        ex, room,
        width=80,
        color=_terminal_color(request),
        base_url=_base_url(request),
        next_id=next_id,
    )
    return PlainTextResponse(body, media_type="text/plain; charset=utf-8")


@app.get("/memoire", include_in_schema=False)
def memoire_screen(request: Request) -> PlainTextResponse:
    revived, counts, total = memoire.snapshot()
    body = curl_text.render_memoire(
        revived, counts, total,
        exhibit_total=len(store.EXHIBITS),
        width=80,
        color=_terminal_color(request),
        base_url=_base_url(request),
    )
    return PlainTextResponse(body, media_type="text/plain; charset=utf-8")


# --------------------------------------------------------------------------- #
# Collective memory: POST /souvenir (state-changing, rate-limited)
# --------------------------------------------------------------------------- #

@app.post("/souvenir", include_in_schema=False)
def souvenir(request: Request, expo: str = Form(default="")) -> PlainTextResponse:
    client_ip = request.client.host if request.client else "unknown"
    if memoire.rate_limited(client_ip):
        return PlainTextResponse(
            "Le musée est submergé de souvenirs : ralentissez un instant, puis réessayez.",
            status_code=429, media_type="text/plain; charset=utf-8",
        )
    ex = store.get_exhibit(expo)
    if ex is None:
        return PlainTextResponse(
            f"Exposition inconnue : {expo!r}. Consultez /salles pour la liste des salles.",
            status_code=400, media_type="text/plain; charset=utf-8",
        )
    total = memoire.revive(expo)
    return PlainTextResponse(
        f"« {ex['name']} » est ravivé dans la mémoire du musée.\n"
        f"Mémoire collective du musée : {total}/{len(store.EXHIBITS)}",
        media_type="text/plain; charset=utf-8",
    )


@app.get("/memory", include_in_schema=False)
def memory_json() -> dict[str, int]:
    """Collective memory as JSON for the web site header."""
    return {"count": memoire.total(), "total": len(store.EXHIBITS)}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)