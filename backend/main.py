"""VNStack backend - FastAPI skeleton.

Exposes GET /health returning {"status":"ok"} and enables CORS.
Run:  uvicorn main:app --reload --port 8000
"""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="VNStack Backend", version="0.1.0")

# Origins allowed to call this backend.
# Read from CORS_ORIGINS (comma-separated). If unset, default to the dev server.
def _load_origins() -> list[str]:
    raw = os.environ.get("CORS_ORIGINS", "http://localhost:5173")
    return [o.strip().rstrip("/") for o in raw.split(",") if o.strip()]

ALLOWED_ORIGINS = _load_origins()

app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    """Liveness check. Follows API.md: 200 with {"status":"ok"}."""
    return {"status": "ok"}
