"""Step-1 contract tests for the VNStack museum backend (see API.md)."""
from fastapi.testclient import TestClient

from main import app

client = TestClient(app)


def test_health():
    r = client.get("/health")
    assert r.status_code == 200
    assert r.json() == {"status": "ok"}


# --------------------------------------------------------------------------- #
# GET /rooms
# --------------------------------------------------------------------------- #

def test_rooms_shape():
    r = client.get("/rooms")
    assert r.status_code == 200
    rooms = r.json()
    assert isinstance(rooms, list) and len(rooms) >= 1
    energy = next(x for x in rooms if x["id"] == "energy")
    assert set(energy) == {"id", "name", "description", "exhibit_count"}
    assert energy["exhibit_count"] == 3  # solar-skin, fusion-pebble, tidal-lattice


# --------------------------------------------------------------------------- #
# GET /exhibits
# --------------------------------------------------------------------------- #

def test_exhibits_all():
    r = client.get("/exhibits")
    assert r.status_code == 200
    cards = r.json()
    assert len(cards) == 11
    solar = next(x for x in cards if x["id"] == "solar-skin")
    assert set(solar) == {"id", "name", "year", "room", "summary", "image"}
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
    assert set(detail) == {"id", "name", "year", "room", "summary",
                           "image", "story", "inventor", "impact"}
    assert len(detail["story"]) > 50
    assert detail["inventor"]


def test_exhibit_missing_404():
    r = client.get("/exhibits/does-not-exist")
    assert r.status_code == 404
    assert r.json() == {"error": "exhibit not found"}


# --------------------------------------------------------------------------- #
# Step 1: the remaining contract routes must answer 501
# --------------------------------------------------------------------------- #

def test_curator_ask_501():
    r = client.post("/curator/ask", json={"question": "hello"})
    assert r.status_code == 501
    assert r.json() == {"error": "not implemented"}


def test_collection_post_501():
    r = client.post("/collection", json={"session_id": "s", "exhibit_id": "solar-skin"})
    assert r.status_code == 501


def test_collection_get_501():
    r = client.get("/collection/some-session")
    assert r.status_code == 501


def test_wheel_spin_501():
    r = client.get("/wheel/spin", params={"session_id": "s"})
    assert r.status_code == 501


def test_quiz_next_501():
    r = client.get("/quiz/next")
    assert r.status_code == 501


def test_quiz_answer_501():
    r = client.post("/quiz/answer", json={"id": "q1", "answer": True})
    assert r.status_code == 501


# --------------------------------------------------------------------------- #
# Special root route (curl-moi ça)
# --------------------------------------------------------------------------- #

def test_root_html_for_browser():
    r = client.get("/", headers={"User-Agent": "Mozilla/5.0", "Accept": "text/html"})
    assert r.status_code == 200
    assert "text/html" in r.headers["content-type"]
    assert "Museum" in r.text


def test_root_plaintext_for_curl():
    r = client.get("/", headers={"User-Agent": "curl/8.5.0"})
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/plain")
    for line in r.text.splitlines():
        assert len(line) <= 80
    assert "MUSEUM" in r.text
    assert "/exhibits" in r.text


def test_root_plaintext_without_html_accept():
    r = client.get("/", headers={"Accept": "application/json"})
    assert r.headers["content-type"].startswith("text/plain")