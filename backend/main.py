"""VNStack backend - FastAPI skeleton.

Exposes GET /health returning {"status":"ok"} and enables CORS.
Run:  uvicorn main:app --reload --port 8000
"""

import os

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

app = FastAPI(title="VNStack Backend", version="0.1.0")

# Origins allowed to call this backend in development.
# Production origin comes from the VITE_API_URL-style env var if set.
ALLOWED_ORIGINS = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    os.environ.get("FRONTEND_URL", ""),
    # strip trailing slash if present
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=[o for o in ALLOWED_ORIGINS if o],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.get("/health")
def health():
    """Liveness check. Follows API.md: 200 with {"status":"ok"}."""
    return {"status": "ok"}
