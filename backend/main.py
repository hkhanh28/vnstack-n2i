"""VNStack backend — Musée des réussites de l'humanité (FastAPI).

Read-only museum API (GET /health, /rooms, /exhibits, /exhibits/{id}),
search + related + timeline + exports, the AI curator POST /curator/ask,
the wheel and quiz, and the "curl-moi ça" terminal screens (GET /,
/salles, /salle/{id}, /expo/{id}, /memoire, /memory, POST /souvenir).
See API.md for the contract.

Run:  cd backend && pip install -r requirements.txt && uvicorn main:app --reload --port 8000
"""
from __future__ import annotations

import json
import os
import random
import re
from pathlib import Path
from threading import Lock
from typing import Any, Optional

from fastapi import FastAPI, Form, HTTPException, Query, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import HTMLResponse, JSONResponse, PlainTextResponse, Response
from pydantic import BaseModel, ConfigDict, Field, StrictBool
from starlette.exceptions import HTTPException as StarletteHTTPException

import ai_client
import curl_text
import exports
import glossary
import i18n
import memoire
import quiz_logic
import recommend
import search
import store
import timeline
import wheel_logic

# --------------------------------------------------------------------------- #
# App + CORS (AGENTS.md: allow http://localhost:5173 and the deployed URL)
# --------------------------------------------------------------------------- #

def _load_origins() -> list[str]:
    raw = os.environ.get("CORS_ORIGINS", "http://localhost:5173")
    return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]


# The production site and this Vercel team's preview builds:
# vnstack-n2i-<hash>-vnstack-n2i.vercel.app, vnstack-n2i-git-<branch>-vnstack-n2i.vercel.app.
SITE_ORIGIN_RE = r"https://vnstack-n2i(-(git-[a-z0-9-]+|[a-z0-9]+)-vnstack-n2i)?\.vercel\.app"

app = FastAPI(title="VNStack — Musée des réussites de l'humanité (API)", version="0.2.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=_load_origins(),
    # Production plus this Vercel team's preview builds only. No cookies are
    # used, so credentials stay off.
    allow_origin_regex=SITE_ORIGIN_RE,
    allow_credentials=False,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)


# Contract: every 4xx/5xx body is { "error": "short human readable message" }.
# Registered on Starlette's HTTPException so the framework's own 404 (no such
# route), 405 (wrong method) and 400 (unreadable body) follow it too.
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(request: Request, exc: StarletteHTTPException) -> Response:
    headers = getattr(exc, "headers", None)
    no_route = exc.status_code == 404 and "endpoint" not in request.scope
    if no_route and curl_text.is_terminal_agent(request.headers.get("user-agent")):
        path = curl_text.escape_terminal_text(request.url.path)[:200]
        return PlainTextResponse(
            f"Page inconnue : {path}. Consultez / pour le plan du musée ou /salles pour la liste des salles.\n",
            status_code=404, media_type="text/plain; charset=utf-8", headers=headers,
        )
    return JSONResponse(status_code=exc.status_code, content={"error": str(exc.detail)}, headers=headers)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(status_code=422, content={"error": "invalid request"})


# --------------------------------------------------------------------------- #
# Step 1: read-only museum routes (localized: ?lang= / Accept-Language)
# --------------------------------------------------------------------------- #

_GLOSSARY_FILE = Path(__file__).resolve().parent / "data" / "glossary.json"


def _load_glossary() -> list[dict[str, Any]]:
    try:
        data = json.loads(_GLOSSARY_FILE.read_text(encoding="utf-8"))
        return data if isinstance(data, list) else []
    except (OSError, ValueError):
        return []


GLOSSARY = _load_glossary()


def _lang(request: Request) -> str:
    return i18n.pick_language(
        request.headers.get("accept-language"), request.query_params.get("lang")
    )


# The public museum (feeds, sitemap and JSON-LD link to its pages, not to
# this API, whose own "/#/exhibit/..." would only show the API home page).
SITE_URL = (os.environ.get("SITE_URL") or "https://vnstack-n2i.vercel.app").rstrip("/")


def _site_url(request: Request) -> str:
    origin = request.headers.get("x-museum-origin", "")
    return origin if re.fullmatch(SITE_ORIGIN_RE, origin) else SITE_URL


# HEAD too: uptime monitors often probe with HEAD.
@app.api_route("/health", methods=["GET", "HEAD"])
def health() -> dict[str, str]:
    return {"status": "ok"}


@app.get("/rooms")
def rooms(request: Request) -> list[dict[str, Any]]:
    lang = _lang(request)
    return [i18n.localize(r, lang) for r in store.list_rooms()]


@app.get("/exhibits")
def exhibits(
    request: Request,
    query: Optional[str] = Query(default=None),
    room: Optional[str] = Query(default=None),
) -> list[dict[str, Any]]:
    if room is not None and room not in store.ROOMS:
        raise HTTPException(status_code=404, detail="room not found")
    lang = _lang(request)
    if query:
        hits = search.search(query, store.EXHIBITS, lang=lang, room=room, limit=20)
        return [i18n.localize(store.exhibit_card(h["exhibit"]), lang) for h in hits]
    return [i18n.localize(store.exhibit_card(e), lang)
            for e in store.search_exhibits(room=room)]


@app.get("/exhibits/{exhibit_id}.json-ld")
def exhibit_json_ld(exhibit_id: str, request: Request) -> Response:
    ex = store.get_exhibit(exhibit_id)
    if ex is None:
        raise HTTPException(status_code=404, detail="exhibit not found")
    return Response(
        content=exports.to_json_ld(ex, _site_url(request)),
        media_type="application/ld+json; charset=utf-8",
    )


@app.get("/exhibits/{exhibit_id}")
def exhibit_detail(exhibit_id: str, request: Request) -> dict[str, Any]:
    ex = store.get_exhibit(exhibit_id)
    if ex is None:
        raise HTTPException(status_code=404, detail="exhibit not found")
    lang = _lang(request)
    localized = i18n.localize(ex, lang)
    localized["annotations"] = glossary.annotate(localized.get("story", ""), GLOSSARY)
    return localized


@app.get("/exhibits/{exhibit_id}/related")
def exhibit_related(exhibit_id: str) -> list[dict[str, Any]]:
    if store.get_exhibit(exhibit_id) is None:
        raise HTTPException(status_code=404, detail="exhibit not found")
    return recommend.related(exhibit_id, store.EXHIBITS)


@app.get("/timeline")
def timeline_route(request: Request) -> dict[str, Any]:
    lang = _lang(request)
    data = timeline.build_timeline(store.EXHIBITS)
    for group in data["years"]:
        group["exhibits"] = [i18n.localize(e, lang) for e in group["exhibits"]]
    return data


# --------------------------------------------------------------------------- #
# Exports: CSV, RSS, sitemap, JSON-LD
# --------------------------------------------------------------------------- #

@app.get("/exhibits.csv")
def exhibits_csv() -> Response:
    return Response(
        content=exports.to_csv(store.EXHIBITS),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": "attachment; filename=exhibits.csv"},
    )


@app.get("/feed.xml")
def feed_xml(request: Request) -> Response:
    return Response(
        content=exports.to_rss(store.EXHIBITS, _site_url(request)),
        media_type="application/rss+xml; charset=utf-8",
    )


@app.get("/sitemap.xml")
def sitemap_xml(request: Request) -> Response:
    return Response(
        content=exports.to_sitemap(
            store.EXHIBITS, list(store.ROOMS.values()), _site_url(request)
        ),
        media_type="application/xml; charset=utf-8",
    )


# --------------------------------------------------------------------------- #
# POST /curator/ask — AI guide "Copilote" (server-side key only)
# --------------------------------------------------------------------------- #

class CuratorRequest(BaseModel):
    # "register" would shadow BaseModel.register (ABCMeta), so the field has
    # another Python name but keeps "register" as its JSON key.
    model_config = ConfigDict(populate_by_name=True)

    question: str = Field(..., min_length=1, max_length=500)
    register_: str | None = Field(default=None, max_length=20, alias="register")
    lang: str | None = Field(default=None, max_length=10)


def _client_ip(request: Request) -> str:
    """The visitor's address, for the per-minute limits.

    On Render, request.client is the platform's proxy, shared by every
    visitor; the proxy puts the address it saw last in X-Forwarded-For.
    Taking the last entry means a client cannot pick its own bucket.
    """
    last = request.headers.get("x-forwarded-for", "").split(",")[-1].strip()
    if last:
        return last[:64]
    return request.client.host if request.client else "unknown"


@app.post("/curator/ask")
async def curator_ask(req: CuratorRequest, request: Request) -> dict[str, Any]:
    client_ip = _client_ip(request)
    lang = i18n.pick_language(request.headers.get("accept-language"), req.lang)
    return await ai_client.curator_answer(req.question, client_ip, register=req.register_, lang=lang)


@app.get("/api/ai/status", include_in_schema=False)
def ai_status() -> dict[str, Any]:
    """Usage counters for the AI guide (never any key material)."""
    return {
        "calls_today": ai_client.ai_calls(),
        "daily_cap": ai_client.DAILY_CAP,
        "rate_per_min": ai_client.RATE_PER_MIN,
        "model": os.environ.get("OPENROUTER_MODEL") or ai_client.DEFAULT_MODEL,
    }


# --------------------------------------------------------------------------- #
# Wheel of Time: GET /wheel/spin?session_id=... (casino mechanic)
# --------------------------------------------------------------------------- #

@app.get("/wheel/spin")
async def wheel_spin(
    request: Request,
    # Same rule as the collection sessions: 1-64 letters, digits, "_" or "-".
    session_id: str = Query(..., pattern=r"^[A-Za-z0-9_-]{1,64}$"),
    lang: str = Query(default=None, max_length=10),
) -> dict[str, Any]:
    language = i18n.pick_language(request.headers.get("accept-language"), lang)
    try:
        result = wheel_logic.spin(session_id, store.EXHIBITS, lang=language)
    except ValueError as exc:
        message = str(exc)
        if "spin limit" in message:
            raise HTTPException(status_code=429, detail=message)
        raise HTTPException(status_code=400, detail=message)

    # Useful AI commentary on the spun year; always in character — the
    # curator degrades to the keyword fallback when the AI is unavailable.
    exhibit = next((e for e in store.EXHIBITS if e["id"] == result["exhibit_id"]), None)
    localized = i18n.localize(exhibit, language) if exhibit else None
    name = localized["name"] if localized else result["exhibit_id"]
    question_template = (
        "La roue du musée s’arrête sur « {name} » ({year}). "
        "Que raconter de cette exposition au visiteur qui vient de gagner des jetons ?"
        if language == "fr"
        else
        "The museum wheel stops on “{name}” ({year}). "
        "What can you tell this visitor about the exhibit after they won tokens?"
    )
    question = question_template.format(name=name, year=result["year"])
    client_ip = _client_ip(request)
    comment = await ai_client.curator_answer(question, client_ip, lang=language)
    result["ai_comment"] = comment["answer"]
    result["ai_comment_degraded"] = comment["degraded"]
    return result


# --------------------------------------------------------------------------- #
# Quiz: GET /quiz/next, POST /quiz/answer
# --------------------------------------------------------------------------- #

@app.get("/quiz/next")
def quiz_next(request: Request) -> dict[str, Any]:
    question = quiz_logic.next_question(random, asked_ids=(), lang=_lang(request))
    if question is None:
        raise HTTPException(status_code=404, detail="no questions left")
    return question


class QuizAnswer(BaseModel):
    id: str = Field(..., min_length=1)
    answer: StrictBool  # "yes" or 1 is a client bug, not a true


@app.post("/quiz/answer")
def quiz_answer(req: QuizAnswer, request: Request) -> dict[str, Any]:
    try:
        return quiz_logic.check_answer(req.id, req.answer, lang=_lang(request))
    except KeyError:
        raise HTTPException(status_code=404, detail="question not found")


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
    """Origin printed in the terminal hints ("Suivant : curl -s <origin>/salles").

    Through the Vercel edge middleware the visitor typed the site's address,
    which the middleware passes in X-Museum-Origin; only this team's own
    origins are trusted. Called directly, Render's proxy speaks HTTPS to the
    visitor and plain HTTP to us, so follow X-Forwarded-Proto.
    """
    origin = request.headers.get("x-museum-origin", "")
    if re.fullmatch(SITE_ORIGIN_RE, origin):
        return origin
    base = str(request.base_url).rstrip("/")
    if request.headers.get("x-forwarded-proto") == "https" and base.startswith("http://"):
        base = "https://" + base[len("http://"):]
    return base


def _terminal_width(request: Request) -> int:
    try:
        width = int(request.query_params.get("width", "80"))
    except ValueError:
        raise HTTPException(status_code=400, detail="La largeur doit être un entier positif.")
    if not 1 <= width <= 500:
        raise HTTPException(status_code=400, detail="La largeur doit être comprise entre 1 et 500.")
    # Below 60 columns the copyable curl commands (full https URLs) and the
    # tables cannot fit, so narrow terminals get the 60-column layout intact
    # rather than broken rows.
    return max(width, 60)


@app.api_route("/", methods=["GET", "HEAD"], include_in_schema=False)
def root(request: Request):
    ua = request.headers.get("user-agent", "")
    accept = request.headers.get("accept", "")
    if curl_text.is_curl_request(ua, accept):
        body = curl_text.render_museum_text(
            store.list_rooms(),
            store.search_exhibits(),
            width=_terminal_width(request),
            color=_terminal_color(request),
            memory_saved=memoire.total(),
            memory_total=len(store.EXHIBITS),
            base_url=_base_url(request),
        )
        return PlainTextResponse(body, media_type="text/plain; charset=utf-8")
    return HTMLResponse(
        """<!doctype html>
<html lang="fr"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>API · Musée des réussites de l’humanité — VNStack</title>
<style>body{font-family:system-ui,sans-serif;max-width:760px;margin:3rem auto;padding:0 1rem;line-height:1.6;color:#0b1b4a}
a{color:#002395}code{background:#f1ede4;padding:.1rem .3rem}</style></head>
<body><h1>API du Musée des réussites de l’humanité</h1>
<p>Vous êtes sur l’API du musée (équipe VNStack, Nuit de l’Info 2026).
Le musée se visite ici : <a href="https://vnstack-n2i.vercel.app/">vnstack-n2i.vercel.app</a>.</p>
<p lang="en">This is the museum's API. Visit the museum at
<a href="https://vnstack-n2i.vercel.app/">vnstack-n2i.vercel.app</a>.</p>
<p>API : <a href="/rooms">/rooms</a> · <a href="/exhibits">/exhibits</a> ·
<a href="/exhibits/solar-skin">/exhibits/solar-skin</a> · <a href="/docs">/docs</a></p>
<p>Terminal : <code>curl https://vnstack-n2i.vercel.app/</code></p>
</body></html>"""
    )


@app.get("/salles", include_in_schema=False)
def salles_screen(request: Request) -> PlainTextResponse:
    body = curl_text.render_salles(
        store.list_rooms(),
        width=_terminal_width(request),
        color=_terminal_color(request),
        base_url=_base_url(request),
    )
    return PlainTextResponse(body, media_type="text/plain; charset=utf-8")


@app.get("/salle/{room_id}", include_in_schema=False)
def salle_screen(room_id: str, request: Request) -> PlainTextResponse:
    room = store.ROOMS.get(room_id)
    if room is None:
        return PlainTextResponse(
            f"Salle inconnue : {curl_text.escape_terminal_text(room_id)}. Consultez /salles pour la liste des salles.",
            status_code=404, media_type="text/plain; charset=utf-8",
        )
    body = curl_text.render_salle(
        room,
        store.search_exhibits(room=room_id),
        width=_terminal_width(request),
        color=_terminal_color(request),
        base_url=_base_url(request),
    )
    return PlainTextResponse(body, media_type="text/plain; charset=utf-8")


@app.get("/expo/{exhibit_id}", include_in_schema=False)
def expo_screen(exhibit_id: str, request: Request) -> PlainTextResponse:
    ex = store.get_exhibit(exhibit_id)
    if ex is None:
        return PlainTextResponse(
            f"Exposition inconnue : {curl_text.escape_terminal_text(exhibit_id)}. Consultez /salles pour la liste.",
            status_code=404, media_type="text/plain; charset=utf-8",
        )
    room = store.ROOMS.get(ex["room"], {"name": ex["room"]})
    siblings = store.search_exhibits(room=ex["room"])
    index = next((i for i, e in enumerate(siblings) if e["id"] == exhibit_id), -1)
    next_id = siblings[index + 1]["id"] if index >= 0 and index + 1 < len(siblings) else ""
    body = curl_text.render_expo(
        ex, room,
        width=_terminal_width(request),
        color=_terminal_color(request),
        base_url=_base_url(request),
        next_id=next_id,
    )
    return PlainTextResponse(body, media_type="text/plain; charset=utf-8")


@app.get("/memoire", include_in_schema=False)
def memoire_screen(request: Request) -> PlainTextResponse:
    revived, counts, total = memoire.snapshot()
    with _SOUVENIR_LOCK:
        notes = list(_SOUVENIR_NOTES)
    body = curl_text.render_memoire(
        revived, counts, total,
        exhibit_total=len(store.EXHIBITS),
        width=_terminal_width(request),
        color=_terminal_color(request),
        base_url=_base_url(request),
        notes=notes,
    )
    return PlainTextResponse(body, media_type="text/plain; charset=utf-8")


# --------------------------------------------------------------------------- #
# Collective memory: POST /souvenir (state-changing, rate-limited)
# --------------------------------------------------------------------------- #

# Like exhibit revivals, notes are shared by visitors in this server process.
# A restart clears them; visitor input is never written into catalogue data files.
_SOUVENIR_LOCK = Lock()
_SOUVENIR_NOTES: list[str] = []
MAX_SOUVENIR_NOTES = 200  # oldest notes are forgotten first (bounded memory)


def _next_hint(request: Request, target: str) -> str:
    """The "Suivant : curl -s <site>/memoire" line that ends every screen."""
    try:
        width = _terminal_width(request)
    except HTTPException:
        width = 80
    return "\n".join(curl_text.suivant(target, _base_url(request), width)) + "\n"


@app.post("/souvenir", include_in_schema=False)
def souvenir(
    request: Request,
    texte: Optional[str] = Form(default=None),
    expo: str = Form(default=""),
) -> PlainTextResponse:
    client_ip = _client_ip(request)
    if memoire.rate_limited(client_ip):
        return PlainTextResponse(
            "Le musée est submergé de souvenirs : ralentissez un instant, puis réessayez.\n",
            status_code=429, media_type="text/plain; charset=utf-8",
        )
    if texte is not None or not expo:
        note = curl_text.escape_terminal_text((texte or "").strip())[:280]
        if not note:
            return PlainTextResponse(
                "Écrivez quelques mots dans le champ texte pour laisser un souvenir.\n",
                status_code=400, media_type="text/plain; charset=utf-8",
            )
        with _SOUVENIR_LOCK:
            _SOUVENIR_NOTES.append(note)
            del _SOUVENIR_NOTES[:-MAX_SOUVENIR_NOTES]
            note_count = len(_SOUVENIR_NOTES)
        return PlainTextResponse(
            f"Merci, votre souvenir a rejoint la mémoire du musée.\n"
            f"Souvenirs partagés : {note_count}\n"
            + _next_hint(request, "/memoire"),
            media_type="text/plain; charset=utf-8",
        )
    ex = store.get_exhibit(expo)
    if ex is None:
        return PlainTextResponse(
            f"Exposition inconnue : {curl_text.escape_terminal_text(repr(expo))[:120]}. Consultez /salles pour la liste des salles.\n",
            status_code=400, media_type="text/plain; charset=utf-8",
        )
    total = memoire.revive(expo)
    return PlainTextResponse(
        f"« {ex['name']} » est ravivé dans la mémoire du musée.\n"
        f"Mémoire du musée : {total}/{len(store.EXHIBITS)}\n"
        + _next_hint(request, "/memoire"),
        media_type="text/plain; charset=utf-8",
    )


@app.get("/memory", include_in_schema=False)
def memory_json() -> dict[str, int]:
    """Collective memory as JSON for the web site header.

    count/total are the exhibits revived with POST /souvenir expo=<id>;
    notes is the number of free-text souvenirs (POST /souvenir texte=...),
    so both curl commands visibly change what the website header shows.
    """
    with _SOUVENIR_LOCK:
        notes = len(_SOUVENIR_NOTES)
    return {"count": memoire.total(), "total": len(store.EXHIBITS), "notes": notes}


if __name__ == "__main__":
    import uvicorn

    uvicorn.run("main:app", host="127.0.0.1", port=8000, reload=True)
