""""curl-moi ça" challenge: 80-column terminal screens, collective memory.

Every screen is tested with colours on and off; ANSI escapes count as
zero width. No screen may ever contain "<" (no HTML tags). The souvenir
POST is tested with the real store (no network).
"""
import re

import pytest
from fastapi.testclient import TestClient

import memoire
from curl_text import is_curl_request, strip_ansi
from main import app

client = TestClient(app)

ANSI = re.compile(r"\x1b\[[0-9;]*m")
SCREENS = ["/", "/salles", "/salle/energy", "/expo/solar-skin", "/memoire"]


@pytest.fixture(autouse=True)
def _clean_memory(monkeypatch):
    monkeypatch.delenv("NO_COLOR", raising=False)
    monkeypatch.setenv("TERM", "xterm-256color")
    memoire.reset()
    yield
    memoire.reset()


def _max_visible(body: str) -> int:
    return max(len(strip_ansi(line)) for line in body.splitlines())


# --------------------------------------------------------------------------- #
# 80 columns and no HTML, everywhere
# --------------------------------------------------------------------------- #

def test_all_screens_within_80_columns_with_colour():
    for path in SCREENS:
        r = client.get(path, headers={"User-Agent": "curl/8.5.0"})
        assert r.status_code == 200, path
        assert _max_visible(r.text) <= 80, path


def test_all_screens_within_80_columns_no_colour():
    for path in SCREENS:
        r = client.get(path + "?nocolor=1", headers={"User-Agent": "curl/8.5.0"})
        assert r.status_code == 200, path
        assert max(len(line) for line in r.text.splitlines()) <= 80, path
        assert "\x1b[" not in r.text, path


def test_nocolor_query_switch():
    r = client.get("/salles?nocolor=1")
    assert "\x1b[" not in r.text
    r = client.get("/salles")
    assert "\x1b[" in r.text


def test_no_html_tags_in_any_screen():
    for path in SCREENS:
        r = client.get(path)
        assert r.status_code == 200, path
        assert "<" not in r.text, path


def test_terminal_routes_always_plain_text_even_for_browsers():
    # the judge may run these from anywhere: no UA sniffing on the screens
    for path in ["/salles", "/salle/energy", "/expo/solar-skin", "/memoire"]:
        r = client.get(path, headers={"User-Agent": "Mozilla/5.0", "Accept": "text/html"})
        assert r.headers["content-type"].startswith("text/plain"), path
        assert "<" not in r.text, path


# --------------------------------------------------------------------------- #
# Curl detection (root route)
# --------------------------------------------------------------------------- #

def test_curl_detection_covers_curl_wget_httpie():
    assert is_curl_request("curl/8.5.0", "text/html") is True
    assert is_curl_request("Wget/1.21.4", "text/html") is True
    assert is_curl_request("HTTPie/3.2.2", "text/html") is True
    assert is_curl_request("Mozilla/5.0 (Windows NT 10.0)", "text/html") is False
    assert is_curl_request("Mozilla/5.0", "application/json") is True  # no HTML accepted


def test_root_html_for_real_browsers():
    r = client.get("/", headers={"User-Agent": "Mozilla/5.0", "Accept": "text/html"})
    assert r.status_code == 200
    assert "text/html" in r.headers["content-type"]


def test_root_screen_shows_museum_and_commands():
    r = client.get("/", headers={"User-Agent": "curl/8.5.0"})
    assert "MUSEUM" in r.text
    assert "Tout semble s'effacer." in r.text
    assert "Suivant :" in r.text
    assert "/salles" in r.text


def test_every_screen_suggests_a_next_command():
    for path in ["/", "/salles", "/salle/energy", "/expo/solar-skin", "/memoire"]:
        r = client.get(path)
        assert "Suivant :" in r.text, path


# --------------------------------------------------------------------------- #
# Screens content
# --------------------------------------------------------------------------- #

def test_salles_lists_six_rooms_with_counts():
    r = client.get("/salles?nocolor=1")
    for name in ("ÉNERGIE", "SANTÉ", "ESPACE", "SOCIÉTÉ", "NATURE", "CULTURE"):
        assert name in r.text, name
    assert "6" in r.text  # exhibit counts


def test_salle_table_has_year_name_id():
    r = client.get("/salle/energy?nocolor=1")
    assert "ANNÉE" in r.text
    assert "solar-skin" in r.text
    assert "Solar Skin" in r.text
    assert "2031" in r.text


def test_expo_screen_has_metadata_story_and_fragment():
    r = client.get("/expo/solar-skin?nocolor=1")
    assert "Solar Skin" in r.text
    assert "Année : 2031" in r.text
    assert "Inventeur" in r.text
    assert "HISTOIRE" in r.text
    # the fragment is introduced as what the museum almost forgot
    assert "Presque oublié :" in r.text


def test_unknown_room_and_exhibit_return_404_text():
    r = client.get("/salle/nope")
    assert r.status_code == 404
    assert "Salle inconnue" in r.text
    r = client.get("/expo/nope")
    assert r.status_code == 404
    assert "Exposition inconnue" in r.text


# --------------------------------------------------------------------------- #
# Collective memory: POST /souvenir, GET /memoire, GET /memory
# --------------------------------------------------------------------------- #

def test_souvenir_changes_the_counter():
    r = client.post("/souvenir", data={"expo": "solar-skin"})
    assert r.status_code == 200
    assert r.headers["content-type"].startswith("text/plain")
    assert "Mémoire du musée : 1/36" in r.text
    assert client.get("/memory").json() == {"count": 1, "total": 36, "notes": 0}

    client.post("/souvenir", data={"expo": "solar-skin"})
    r = client.post("/souvenir", data={"expo": "fusion-pebble"})
    assert "Mémoire du musée : 3/36" in r.text


def test_memoire_lists_revived_exhibits():
    client.post("/souvenir", data={"expo": "solar-skin"})
    client.post("/souvenir", data={"expo": "solar-skin"})
    r = client.get("/memoire?nocolor=1")
    assert r.status_code == 200
    assert "solar-skin" in r.text
    assert "2 fois" in r.text
    assert "2/36" in r.text


def test_memoire_empty_state():
    r = client.get("/memoire?nocolor=1")
    assert "Personne n'a encore ravivé" in r.text
    assert "0/36" in r.text


def test_souvenir_unknown_id_returns_400_text():
    r = client.post("/souvenir", data={"expo": "does-not-exist"})
    assert r.status_code == 400
    assert "Exposition inconnue" in r.text
    assert client.get("/memory").json() == {"count": 0, "total": 36, "notes": 0}


def test_souvenir_missing_field_returns_400():
    r = client.post("/souvenir", data={})
    assert r.status_code == 400
    assert "Écrivez" in r.text


def test_souvenir_rate_limit_per_ip(monkeypatch):
    monkeypatch.setattr(memoire, "POSTS_PER_MIN", 2)
    for _ in range(2):
        r = client.post("/souvenir", data={"expo": "solar-skin"})
        assert r.status_code == 200
    r = client.post("/souvenir", data={"expo": "solar-skin"})
    assert r.status_code == 429
    assert "ralentissez" in r.text
    # the rejected post did not count
    assert client.get("/memory").json()["count"] == 2


def test_souvenir_rate_limit_is_per_visitor_behind_the_proxy(monkeypatch):
    monkeypatch.setattr(memoire, "POSTS_PER_MIN", 1)
    post = lambda ip: client.post(  # noqa: E731
        "/souvenir", data={"expo": "solar-skin"}, headers={"X-Forwarded-For": ip}
    ).status_code
    assert post("203.0.113.7") == 200
    assert post("203.0.113.8") == 200
    assert post("203.0.113.7") == 429


def test_souvenir_buckets_forget_past_minutes(monkeypatch):
    monkeypatch.setattr(memoire, "_minute_buckets", {f"ip{i}": ("old", 1) for i in range(5001)})
    assert memoire.rate_limited("fresh") is False
    assert list(memoire._minute_buckets) == ["fresh"]


def test_text_souvenir_shows_up_in_the_memory_counter():
    """A free-text souvenir does not revive an exhibit, but the website
    header must still show that the museum received it."""
    before = client.get("/memory").json()["notes"]
    r = client.post("/souvenir", data={"texte": "Bonjour du jury"})
    assert r.status_code == 200
    after = client.get("/memory").json()
    assert after["notes"] == before + 1
    assert after["count"] == 0  # a note is not an exhibit revival


def test_rejected_text_souvenir_does_not_move_the_counter():
    before = client.get("/memory").json()["notes"]
    assert client.post("/souvenir", data={"texte": "   "}).status_code == 400
    assert client.get("/memory").json()["notes"] == before
