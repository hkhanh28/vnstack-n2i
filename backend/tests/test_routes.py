"""Step-1 contract tests for the VNStack museum backend (see API.md)."""
import re

import pytest
from fastapi.testclient import TestClient

import ai_client
import store
from main import app

client = TestClient(app)

ANSI = re.compile(r"\x1b\[[0-9;]*m")


@pytest.fixture(autouse=True)
def _no_live_ai(monkeypatch):
    """Every route test stays hermetic: the AI provider is never called."""
    monkeypatch.setattr(ai_client, "has_key", lambda: False)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


def test_cors_accepts_production_and_team_previews():
    """Production and this Vercel team's preview builds are allowed."""
    for origin in (
        "https://vnstack-n2i.vercel.app",
        "https://vnstack-n2i-8uvjpzd7p-vnstack-n2i.vercel.app",
        "https://vnstack-n2i-git-claude-translate-exhibit-extras-vnstack-n2i.vercel.app",
    ):
        r = client.options(
            "/rooms",
            headers={
                "Origin": origin,
                "Access-Control-Request-Method": "GET",
            },
        )
        assert r.status_code == 200
        assert r.headers.get("access-control-allow-origin") == origin
    # look-alike domains and other Vercel teams stay blocked
    for origin in (
        "https://vnstack-n2i.vercel.app.evil.example",
        "https://vnstack-n2i-git-x-team.vercel.app",
        "https://vnstack-n2i-copy.vercel.app",
    ):
        r = client.options(
            "/rooms",
            headers={"Origin": origin, "Access-Control-Request-Method": "GET"},
        )
        assert r.headers.get("access-control-allow-origin") is None


def test_cors_never_allows_credentials():
    r = client.options(
        "/rooms",
        headers={"Origin": "https://vnstack-n2i.vercel.app", "Access-Control-Request-Method": "GET"},
    )
    assert r.headers.get("access-control-allow-credentials") is None


# --------------------------------------------------------------------------- #
# GET /rooms
# --------------------------------------------------------------------------- #

def test_rooms_shape():
    r = client.get("/rooms")
    assert r.status_code == 200
    rooms = r.json()
    assert isinstance(rooms, list) and len(rooms) >= 1
    energy = next(x for x in rooms if x["id"] == "energy")
    # contract fields plus the additive name_en/description_en
    assert {"id", "name", "description", "exhibit_count"} <= set(energy)
    assert "name_en" in energy and "description_en" in energy
    assert energy["exhibit_count"] == 6


# --------------------------------------------------------------------------- #
# GET /exhibits
# --------------------------------------------------------------------------- #

def test_exhibits_all():
    r = client.get("/exhibits")
    assert r.status_code == 200
    cards = r.json()
    assert len(cards) == 36
    solar = next(x for x in cards if x["id"] == "solar-skin")
    # contract fields plus the additive fragment / *_en fields
    assert {"id", "name", "year", "room", "summary", "image"} <= set(solar)
    assert "fragment" in solar and "name_en" in solar and "summary_en" in solar
    assert solar["room"] == "energy"
    assert solar["year"] == 2031
    assert "story" not in solar  # card form has no story


def test_exhibits_filter_room():
    r = client.get("/exhibits", params={"room": "energy"})
    assert all(e["room"] == "energy" for e in r.json())


def test_exhibits_filter_query():
    r = client.get("/exhibits", params={"query": "solar"})
    ids = {e["id"] for e in r.json()}
    assert {"solar-skin", "solar-glider"} <= ids


def test_exhibits_bad_room_404():
    r = client.get("/exhibits", params={"room": "nope"})
    assert r.status_code == 404
    assert r.json() == {"error": "room not found"}


# --------------------------------------------------------------------------- #
# GET /exhibits/{id}
# --------------------------------------------------------------------------- #

def test_exhibit_detail():
    r = client.get("/exhibits/solar-skin")
    assert r.status_code == 200
    detail = r.json()
    # contract fields plus the new catalogue fields and story annotations
    assert {"id", "name", "year", "room", "summary",
            "image", "story", "inventor", "impact"} <= set(detail)
    assert "fragment" in detail and "name_en" in detail and "story_en" in detail
    assert isinstance(detail["annotations"], list)
    assert len(detail["story"]) > 50
    assert detail["inventor"]


def test_exhibit_missing_404():
    r = client.get("/exhibits/does-not-exist")
    assert r.status_code == 404
    assert r.json() == {"error": "exhibit not found"}


# --------------------------------------------------------------------------- #
# Collections live in the browser (site) and in the MCP server (AI visitors);
# the REST API has no /collection route.
# --------------------------------------------------------------------------- #

def test_no_rest_collection_route():
    assert client.post("/collection", json={"session_id": "s", "exhibit_id": "solar-skin"}).status_code in (404, 405)
    assert client.get("/collection/some-session").status_code == 404


def test_wheel_spin():
    r = client.get("/wheel/spin", params={"session_id": "jury"})
    assert r.status_code == 200
    body = r.json()
    assert {"year", "exhibit_id", "tokens_won", "tokens_total",
            "streak", "jackpot", "mise", "mise_budget",
            "ai_comment", "ai_comment_degraded"} <= set(body)
    assert 2006 <= body["year"] <= 2046
    assert body["exhibit_id"] in {e["id"] for e in store.EXHIBITS}
    assert 0 <= body["tokens_won"] <= 5
    assert body["tokens_total"] >= body["tokens_won"]
    assert isinstance(body["streak"], int) and body["streak"] >= 1
    assert body["mise"] >= 1 and body["mise_budget"] >= 0
    # degraded (no key): the commentary stays in character
    assert body["ai_comment_degraded"] is True
    assert "mémoire" in body["ai_comment"]


def test_wheel_commentary_degrades_when_cap_is_zero(monkeypatch):
    """AI_DAILY_CALL_CAP=0: commentary still appears, in character, HTTP 200."""
    monkeypatch.setattr(ai_client, "DAILY_CAP", 0)
    r = client.get("/wheel/spin", params={"session_id": "capzero"})
    assert r.status_code == 200
    body = r.json()
    assert body["ai_comment_degraded"] is True
    assert "mémoire" in body["ai_comment"]
    assert body["exhibit_id"] in {e["id"] for e in store.EXHIBITS}


def test_wheel_commentary_degrades_with_bad_key(monkeypatch):
    """A configured-but-ineffective key must not break the wheel (HTTP 200)."""
    monkeypatch.setenv("OPENROUTER_API_KEY", "sk-invalid-test-key")
    monkeypatch.setattr(ai_client, "has_key", lambda: True)

    async def failing_provider(question, system_prompt, *, client=None):
        raise RuntimeError("401 from provider")

    monkeypatch.setattr(ai_client, "_call_provider", failing_provider)
    r = client.get("/wheel/spin", params={"session_id": "badkey"})
    assert r.status_code == 200
    body = r.json()
    assert body["ai_comment_degraded"] is True
    assert body["ai_comment"].strip()


def test_wheel_commentary_uses_ai_when_available(monkeypatch):
    monkeypatch.setenv("OPENROUTER_API_KEY", "test-key")
    monkeypatch.setattr(ai_client, "has_key", lambda: True)
    fake_json = (
        '{"answer": "Le Solar Skin coud la lumière du jour en électricité, '
        'c\'est la fierté de la salle Énergie.", "confidence": "high", '
        '"exhibit_ids": ["solar-skin"]}'
    )

    async def ok_provider(question, system_prompt, *, client=None):
        return fake_json

    monkeypatch.setattr(ai_client, "_call_provider", ok_provider)
    r = client.get("/wheel/spin", params={"session_id": "happy"})
    assert r.status_code == 200
    body = r.json()
    assert body["ai_comment_degraded"] is False
    assert "Solar Skin" in body["ai_comment"]


def test_wheel_spin_requires_session():
    r = client.get("/wheel/spin")
    assert r.status_code == 422


def test_wheel_spin_limit_returns_429(monkeypatch):
    from unittest.mock import patch as mock_patch

    with mock_patch("wheel_logic.monotonic", return_value=100):
        for _ in range(20):
            client.get("/wheel/spin", params={"session_id": "spammer"})
        r = client.get("/wheel/spin", params={"session_id": "spammer"})
    assert r.status_code == 429
    assert "spin limit" in r.json()["error"]


def test_wheel_spin_other_errors_return_400(monkeypatch):
    monkeypatch.setattr(
        "main.wheel_logic.spin",
        lambda *a, **k: (_ for _ in ()).throw(ValueError("boom")),
    )
    r = client.get("/wheel/spin", params={"session_id": "boom"})
    assert r.status_code == 400
    assert r.json()["error"] == "boom"


def test_quiz_next():
    r = client.get("/quiz/next")
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"id", "statement", "exhibit_id"}
    assert body["statement"]


def test_quiz_answer():
    q = client.get("/quiz/next").json()
    r = client.post("/quiz/answer", json={"id": q["id"], "answer": True})
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"correct", "explanation", "tokens_won"}
    assert body["tokens_won"] in (0, 2)


def test_quiz_answer_unknown_question_404():
    r = client.post("/quiz/answer", json={"id": "nope", "answer": True})
    assert r.status_code == 404


# --------------------------------------------------------------------------- #
# Teammate modules wired in: related, timeline, exports, localization
# --------------------------------------------------------------------------- #

def test_related():
    r = client.get("/exhibits/solar-skin/related")
    assert r.status_code == 200
    body = r.json()
    assert 0 < len(body) <= 3
    assert all(set(item) == {"exhibit_id", "reason"} for item in body)
    assert all(item["exhibit_id"] != "solar-skin" for item in body)


def test_related_unknown_exhibit_404():
    assert client.get("/exhibits/nope/related").status_code == 404


def test_timeline():
    r = client.get("/timeline")
    assert r.status_code == 200
    body = r.json()
    assert set(body) == {"years", "gaps", "span"}
    years = [g["year"] for g in body["years"]]
    assert years == sorted(years)
    assert sum(len(g["exhibits"]) for g in body["years"]) == 36
    assert body["span"] == [min(years), max(years)]


def test_exports_csv_rss_sitemap_jsonld():
    r = client.get("/exhibits.csv")
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/csv")
    assert r.text.splitlines()[0].startswith("id,")
    assert len(r.text.splitlines()) == 37  # header + 36 exhibits

    r = client.get("/feed.xml")
    assert r.status_code == 200
    assert "application/rss+xml" in r.headers["content-type"]
    assert "<rss" in r.text and "<item>" in r.text

    r = client.get("/sitemap.xml")
    assert r.status_code == 200
    assert "application/xml" in r.headers["content-type"]
    assert "<urlset" in r.text

    r = client.get("/exhibits/solar-skin.json-ld")
    assert r.status_code == 200
    assert "application/ld+json" in r.headers["content-type"]
    assert '"@type": "CreativeWork"' in r.text


def test_lang_param_localizes_content():
    fr = client.get("/exhibits/solar-skin").json()
    en = client.get("/exhibits/solar-skin?lang=en").json()
    assert fr["summary"] != en["summary"]
    assert en["summary"] == en["summary_en"]
    assert en["story"] == en["story_en"]
    room_en = client.get("/rooms?lang=en").json()
    energy = next(r for r in room_en if r["id"] == "energy")
    assert energy["name"] == energy["name_en"]


def test_accept_language_header_localizes():
    r = client.get("/exhibits/solar-skin", headers={"Accept-Language": "en"})
    assert r.json()["name"] == r.json()["name_en"]


# --------------------------------------------------------------------------- #
# Special root route (curl-moi ça)
# --------------------------------------------------------------------------- #

def test_root_html_for_browser():
    r = client.get("/", headers={"User-Agent": "Mozilla/5.0", "Accept": "text/html"})
    assert r.status_code == 200
    assert "text/html" in r.headers["content-type"]
    assert "Musée des réussites de l’humanité" in r.text
    assert "https://vnstack-n2i.vercel.app/" in r.text


def test_root_plaintext_for_curl():
    r = client.get("/", headers={"User-Agent": "curl/8.5.0"})
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/plain")
    for line in r.text.splitlines():
        assert len(ANSI.sub("", line)) <= 80  # ANSI escapes count as zero width
    assert "MUSEUM" in r.text
    assert "/exhibits" in r.text


def test_root_plaintext_without_html_accept():
    r = client.get("/", headers={"Accept": "application/json"})
    assert r.headers["content-type"].startswith("text/plain")


def test_feeds_link_to_the_public_site_not_to_the_api():
    feed = client.get("/feed.xml").text
    assert "<link>https://vnstack-n2i.vercel.app/#/exhibit/solar-skin</link>" in feed
    assert "testserver" not in feed
    assert "https://vnstack-n2i.vercel.app/" in client.get("/sitemap.xml").text
    ld = client.get("/exhibits/solar-skin.json-ld").json()
    assert ld["url"] == "https://vnstack-n2i.vercel.app/#/exhibit/solar-skin"
