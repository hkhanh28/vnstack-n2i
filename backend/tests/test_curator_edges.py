"""Edge branches of the degraded-mode and strict-JSON paths.

The MCP ask_curator tool and POST /curator/ask share ai_client.curator_answer
-> store.keyword_answer, so these branches are worth covering directly:
keyword matching, per-room narration fallback, broken/missing data files, the
strict curator-JSON parser, and the provider's missing-key / client lifecycle.
No real network call happens: any provider call is faked to raise immediately.
"""
import asyncio
from pathlib import Path

import httpx
import pytest

import ai_client
import store


@pytest.fixture(autouse=True)
def _hermetic(monkeypatch):
    store._SESSIONS.clear()
    ai_client._minute_buckets.clear()
    ai_client._calls_today = 0
    ai_client._day_key = None
    monkeypatch.delenv("OPENROUTER_API_KEY", raising=False)


# --------------------------------------------------------------------------- #
# store: keyword / degraded answer branches
# --------------------------------------------------------------------------- #

def test_load_missing_data_file_raises(monkeypatch):
    monkeypatch.setattr(store, "DATA_FILE", Path("/nonexistent/exhibits.json"))
    with pytest.raises(FileNotFoundError):
        store._load()


def test_fallback_broken_file_returns_empty(monkeypatch):
    monkeypatch.setattr(store, "_FALLBACK_FILE", Path("/nonexistent/fallback.json"))
    assert store._fallback("fr") == {}


def test_keyword_score_ranks_by_matches():
    scored = store.keyword_score("solar skin")
    assert scored and scored[0][1]["id"] == "solar-skin"


def test_keyword_answer_match_uses_catalogue_names():
    out = store.keyword_answer("solar skin")
    # rooms narration is empty in the data -> the else branch names exhibits
    assert out["confidence"] in ("low", "medium")
    assert "Solar Skin" in out["answer"]
    assert "solar-skin" in out["exhibit_ids"]


# --------------------------------------------------------------------------- #
# ai_client: strict curator-JSON parser branches
# --------------------------------------------------------------------------- #

def test_parse_curator_blank_returns_none():
    assert ai_client.parse_curator_json("   ") is None


def test_parse_curator_fenced_json():
    out = ai_client.parse_curator_json(
        '```json\n{"answer":"A","confidence":"high","exhibit_ids":["solar-skin"]}\n```'
    )
    assert out["answer"] == "A"
    assert out["exhibit_ids"] == ["solar-skin"]


def test_parse_curator_fence_is_linear_on_adversarial_input():
    # A long run of backtick/space tokens made the old `.*?` + `\s*` dot-all
    # regex backtrack super-linearly. The backtick-excluding class must
    # resolve this quickly and return None (no valid envelope) without hanging.
    blob = "```json\n" + "".join("` ``` `  " for _ in range(20000))
    assert ai_client.parse_curator_json(blob) is None


def test_parse_curator_braces_slice_ok():
    out = ai_client.parse_curator_json('prefix {"answer":"B","confidence":"low","exhibit_ids":[]} suffix')
    assert out["answer"] == "B"


def test_parse_curator_bad_slice_returns_none():
    assert ai_client.parse_curator_json('xx {"a": } yy') is None


def test_parse_curator_bad_confidence_defaults_medium():
    out = ai_client.parse_curator_json('{"answer":"C","confidence":"bogus","exhibit_ids":[]}')
    assert out["confidence"] == "medium"


def test_parse_curator_non_dict_returns_none():
    assert ai_client.parse_curator_json("[1, 2, 3]") is None


# --------------------------------------------------------------------------- #
# ai_client: provider call missing-key and client lifecycle
# --------------------------------------------------------------------------- #

def test_call_provider_missing_key_raises():
    with pytest.raises(RuntimeError, match="OPENROUTER_API_KEY"):
        asyncio.run(ai_client._call_provider("question", "system"))


def test_call_provider_creates_and_closes_own_client(monkeypatch):
    class FakeClient:
        def __init__(self, **kwargs):
            pass

        async def post(self, *args, **kwargs):
            raise RuntimeError("network boom")

        async def aclose(self):
            pass

    monkeypatch.setattr(httpx, "AsyncClient", lambda **kw: FakeClient())
    monkeypatch.setenv("OPENROUTER_API_KEY", "some-key")
    with pytest.raises(RuntimeError, match="network boom"):
        asyncio.run(ai_client._call_provider("question", "system"))

def test_ask_curator_caps_the_whole_provider_call(monkeypatch):
    # A provider that keeps sending bytes never trips httpx's per-read
    # timeout; the curator must still give up after TIMEOUT_SECONDS.
    async def trickling_provider(*args, **kwargs):
        await asyncio.sleep(30)
        return "{}"

    monkeypatch.setattr(ai_client, "_call_provider", trickling_provider)
    monkeypatch.setattr(ai_client, "TOTAL_TIMEOUT_SECONDS", 0.05)

    async def run():
        return await asyncio.wait_for(ai_client.ask_curator("Bonjour"), timeout=2)

    assert asyncio.run(run()) is None


def test_total_deadline_never_shorter_than_read_timeout(monkeypatch):
    # A short AI_TIMEOUT_SECONDS must not cut off answers that the provider
    # keeps alive past it; the whole-call deadline stays at least as long.
    import importlib
    monkeypatch.setenv("AI_TIMEOUT_SECONDS", "2")
    monkeypatch.delenv("AI_TOTAL_TIMEOUT_SECONDS", raising=False)
    reloaded = importlib.reload(ai_client)
    try:
        assert reloaded.TOTAL_TIMEOUT_SECONDS == 30.0
        monkeypatch.setenv("AI_TIMEOUT_SECONDS", "45")
        assert importlib.reload(ai_client).TOTAL_TIMEOUT_SECONDS == 45.0
    finally:
        monkeypatch.delenv("AI_TIMEOUT_SECONDS", raising=False)
        importlib.reload(ai_client)
