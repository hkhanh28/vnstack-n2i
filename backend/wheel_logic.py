"""Spin the museum wheel and keep an hourly limit per visitor session."""

import random
from collections import deque
from dataclasses import dataclass, field
from threading import Lock
from time import monotonic


@dataclass
class _Session:
    tokens: int = 0
    spins: deque = field(default_factory=deque)


_lock = Lock()
_sessions: dict[str, _Session] = {}


def spin(session_id: str, exhibits, rng=random) -> dict:
    if not session_id:
        raise ValueError("session ID required")
    if not exhibits:
        raise ValueError("no exhibits available")
    with _lock:
        now = monotonic()
        session = _sessions.setdefault(session_id, _Session())
        while session.spins and session.spins[0] <= now - 3600:
            session.spins.popleft()
        if len(session.spins) >= 20:
            raise ValueError("spin limit reached")
        exhibit = rng.choice(exhibits)
        earned = rng.choices(range(6), weights=(30, 30, 20, 12, 6, 2), k=1)[0]
        result = {
            "year": exhibit["year"],
            "exhibit_id": exhibit["id"],
            "tokens_won": earned,
            "tokens_total": session.tokens + earned,
        }
        session.tokens = result["tokens_total"]
        session.spins.append(now)
        return result
