"""VNStack backend — Museum of the Future (FastAPI).

Step 1 (implemented): GET /health, GET /rooms, GET /exhibits, GET /exhibits/{id},
plus the special root route (HTML for browsers, 80-column plain text for curl).
Not implemented yet (return 501): /curator/ask, /collection, /wheel/spin,
/quiz/next, /quiz/answer. See API.md for the full contract.

Run:  cd backend && pip install -r requirements.txt && uvicorn main:app --reload --port 8000
"""
from __future__ import annotations

import os
import textwrap
from typing import Any, Optional

from fastapi import FastAPI, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse
from pydantic import BaseModel, Field

import ai_client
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

_NOT_IMPLEMENTED = ["/collection", "/wheel", "/quiz"]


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
# Special route (side challenge "curl-moi ça"): HTML for browsers, plain map
# for curl / anything that does not accept HTML. Wrapped at 80 columns.
# --------------------------------------------------------------------------- #

def _museum_map() -> str:
    lines = [
        "+-----------------------------------------------------------------------------+",
        "|                VNSTACK — MUSEUM OF THE FUTURE (WHEEL OF TIME)               |",
        "+-----------------------------------------------------------------------------+",
    ]
    for r in store.list_rooms():
        lines.append(f"| {('Room: ' + r['name'] + '  (' + str(r['exhibit_count']) + ' exhibits)'):<77}|")
        lines.append(f"| {r['description']:<77}|")
        for e in store.search_exhibits(room=r["id"]):
            lines.append(f"|   * {e['name']}  [{e['year']}]  ({e['id']}){'':<20}|")
        lines.append("+-----------------------------------------------------------------------------+")
    lines += [
        "",
        "Coming later: /curator/ask (AI guide), /collection, /wheel/spin, /quiz.",
        "Menu: /health /rooms /exhibits /exhibits/{id}  —  API doc: /docs",
    ]
    return "\n".join(lines)


@app.get("/", include_in_schema=False)
def root(request: Request):
    ua = request.headers.get("user-agent", "").lower()
    accept = request.headers.get("accept", "")
    if "curl" in ua or "text/html" not in accept:
        map_text = "\n".join(
            line if len(line) <= 80 else "\n".join(textwrap.wrap(line, width=80))
            for line in _museum_map().splitlines()
        )
        return PlainTextResponse(map_text, media_type="text/plain; charset=utf-8")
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


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)