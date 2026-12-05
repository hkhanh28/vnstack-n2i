"""Collective memory of the museum (server-side, in-memory, thread-safe).

The theme is fading memory: visitors can revive an exhibit with
POST /souvenir; the museum remembers which exhibits were revived and
how many times. State lives only in this process (a fresh deploy starts
from zero), guarded by a lock. Also hosts the per-IP rate limit for
souvenirs (30 posts per minute).
"""
from __future__ import annotations

import threading
from datetime import datetime, timezone

_LOCK = threading.Lock()
_REVIVED: set[str] = set()       # exhibit ids revived at least once
_COUNTS: dict[str, int] = {}     # exhibit id -> number of revivals
_TOTAL = 0                       # total revival actions by all visitors

POSTS_PER_MIN = 30               # souvenir posts allowed per minute per IP
_minute_buckets: dict[str, tuple[str, int]] = {}


def _utc_minute() -> str:
    return datetime.now(timezone.utc).strftime("%Y-%m-%dT%H:%M")


def revive(exhibit_id: str) -> int:
    """Record one revival; returns the new collective total."""
    global _TOTAL
    with _LOCK:
        _REVIVED.add(exhibit_id)
        _COUNTS[exhibit_id] = _COUNTS.get(exhibit_id, 0) + 1
        _TOTAL += 1
        return _TOTAL


def rate_limited(client_ip: str) -> bool:
    """True when client_ip exceeds POSTS_PER_MIN souvenir posts this minute."""
    key = _utc_minute()
    with _LOCK:
        entry = _minute_buckets.get(client_ip)
        if entry is None or entry[0] != key:
            if len(_minute_buckets) > 5000:  # forget visitors from past minutes
                for ip in [ip for ip, (minute, _) in _minute_buckets.items() if minute != key]:
                    del _minute_buckets[ip]
            _minute_buckets[client_ip] = (key, 1)
            return False
        if entry[1] >= POSTS_PER_MIN:
            return True
        _minute_buckets[client_ip] = (key, entry[1] + 1)
        return False


def total() -> int:
    return _TOTAL


def snapshot() -> tuple[set[str], dict[str, int], int]:
    """(revived ids, per-exhibit counts, total) — a safe copy for rendering."""
    with _LOCK:
        return set(_REVIVED), dict(_COUNTS), _TOTAL


def reset() -> None:
    """Clear all state (tests)."""
    global _TOTAL
    with _LOCK:
        _REVIVED.clear()
        _COUNTS.clear()
        _TOTAL = 0
        _minute_buckets.clear()
