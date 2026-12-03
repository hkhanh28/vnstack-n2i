"""Museum data layer — loads room/exhibit data from backend/data/exhibits.json.

This module is shared by the FastAPI app (main.py) and the MCP server
(mcp_server.py). The JSON file is the single source of truth: the team mate
edits backend/data/exhibits.json directly, and the server picks it up on
restart (data is loaded once at import time).

Step 1 scope: read-only museum routes. The curator, collection, wheel and quiz
features are NOT implemented yet (their HTTP routes return 501); their logic
will live here in later steps.

Run layout note: the backend is a flat module (uvicorn main:app from this
directory), so imports are plain `import store`, not package-relative.
"""
from __future__ import annotations

import json
from pathlib import Path
from typing import Any

DATA_FILE = Path(__file__).resolve().parent / "data" / "exhibits.json"


def _load() -> dict[str, Any]:
    if not DATA_FILE.exists():
        raise FileNotFoundError(
            f"Missing exhibit data file: {DATA_FILE}. "
            "Create it or restore it from git."
        )
    with open(DATA_FILE, encoding="utf-8") as f:
        return json.load(f)


_DATA = _load()
ROOMS: dict[str, dict[str, str]] = {r["id"]: r for r in _DATA["rooms"]}
EXHIBITS: list[dict[str, Any]] = _DATA["exhibits"]


# --------------------------------------------------------------------------- #
# Read queries (contract shapes)
# --------------------------------------------------------------------------- #

def list_rooms() -> list[dict[str, Any]]:
    """GET /rooms -> [{"id", "name", "description", "exhibit_count"}]. """
    out = []
    for rid, meta in ROOMS.items():
        out.append({
            "id": rid,
            "name": meta["name"],
            "description": meta["description"],
            "exhibit_count": sum(1 for e in EXHIBITS if e["room"] == rid),
        })
    return out


def get_exhibit(exhibit_id: str) -> dict[str, Any] | None:
    """GET /exhibits/{id} -> full exhibit {"id", "name", "year", "room",
    "summary", "image", "story", "inventor", "impact"} or None."""
    for e in EXHIBITS:
        if e["id"] == exhibit_id:
            return dict(e)
    return None


def search_exhibits(query: str | None = None, room: str | None = None) -> list[dict[str, Any]]:
    """GET /exhibits -> exhibit cards; optional filters: query (text search in
    name, summary, story and inventor), room (room id)."""
    results = [e for e in EXHIBITS if (room is None or e["room"] == room)]
    if query:
        q = query.lower()
        results = [e for e in results
                   if q in e["name"].lower()
                   or q in e["summary"].lower()
                   or q in e["story"].lower()
                   or q in e["inventor"].lower()]
    return [{k: e[k] for k in ("id", "name", "year", "room", "summary", "image")}
            for e in results]