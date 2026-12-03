"""Pluggable AI client for /curator/ask — STUB, not wired yet.

Step 1 scope says /curator/ask is not implemented (the route returns 501).
This module keeps the future plug-in point for the AI guide:
- nothing imports it yet;
- the next step will add an OpenAI/OpenRouter-backed implementation here and
  a keyword-search fallback in store.py, then enable the route in main.py.

Per AGENTS.md: never put API keys in code or commits — read them from the
environment only.
"""
from __future__ import annotations


class CuratorAI:
    """Base class for the AI guide. Implemented in a later step."""

    def answer(self, question: str, context: str) -> str | None:
        raise NotImplementedError("curator AI is built in a later step")


def get_curator() -> CuratorAI:
    """Return the configured curator client.

    For now no AI is configured, so this raises; main.py's /curator/ask stays
    501 until step 2 wires it (env-gated, with keyword fallback per API.md).
    """
    raise NotImplementedError("curator AI is built in a later step")