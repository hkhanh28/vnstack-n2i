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
    last_year: int | None = None
    streak: int = 0


_lock = Lock()
_sessions: dict[str, _Session] = {}

JACKPOT_MESSAGES = {
    "en": (
        "Jackpot! The year {year} comes back on the wheel, {streak} times in a "
        "row. The museum's memory grows — hold on to this memory."
    ),
    "fr": (
        "Jackpot ! L’année {year} revient sur la roue, {streak} fois de suite. "
        "La mémoire du musée s’étoffe — gardez précieusement ce souvenir."
    ),
}


def spin(session_id: str, exhibits, rng=random, lang: str = "fr") -> dict:
    if not session_id:
        raise ValueError("session ID required")
    if not exhibits:
        raise ValueError("no exhibits available")
    with _lock:
        now = monotonic()
        if session_id not in _sessions and len(_sessions) >= 5000:
            # Bounded memory: forget sessions with no spin in the last hour.
            for key in [k for k, s in _sessions.items() if not s.spins or s.spins[-1] <= now - 3600]:
                del _sessions[key]
        session = _sessions.setdefault(session_id, _Session())
        while session.spins and session.spins[0] <= now - 3600:
            session.spins.popleft()
        if len(session.spins) >= 20:
            raise ValueError("spin limit reached")
        exhibit = rng.choice(exhibits)
        year = exhibit["year"]
        # lucky streak + jackpot: the same year spun twice in a row
        if session.last_year == year:
            session.streak += 1
            jackpot = session.streak >= 2
        else:
            session.streak = 1
            jackpot = False
        session.last_year = year
        earned = rng.choices(range(6), weights=(30, 30, 20, 12, 6, 2), k=1)[0]
        mise = len(session.spins) + 1  # jetons misés cette heure (cette tournée incluse)
        result = {
            "year": year,
            "exhibit_id": exhibit["id"],
            "tokens_won": earned,
            "tokens_total": session.tokens + earned,
            "streak": session.streak,
            "jackpot": jackpot,
            "mise": mise,
            "mise_budget": 20 - mise,
        }
        if jackpot:
            result["jackpot_message"] = JACKPOT_MESSAGES.get(lang, JACKPOT_MESSAGES["fr"]).format(
                year=year, streak=session.streak
            )
        session.tokens = result["tokens_total"]
        session.spins.append(now)
        return result
