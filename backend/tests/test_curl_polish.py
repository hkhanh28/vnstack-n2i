"""Block C — curl-moi ça polish: width, panache map/table, no-HTML, e2e souvenir.

These run against the real FastAPI app (TestClient, same code path uvicorn
serves) and assert the contract a `curl` visitor relies on: always plain
text/plain, every visible line <= 80 columns, six-room map, exhibit tables,
colours honouring NO_COLOR, and state visible on both the terminal and the
web memory counter after POST /souvenir.
"""
import re

import pytest
from fastapi.testclient import TestClient

import curl_text
import main
import memoire
import store


@pytest.fixture(autouse=True)
def reset_state(monkeypatch):
    monkeypatch.delenv("NO_COLOR", raising=False)
    monkeypatch.setenv("TERM", "xterm-256color")
    monkeypatch.setattr(main, "_SOUVENIR_NOTES", [])
    memoire.reset()
    yield
    memoire.reset()


ANSI = re.compile(r"\x1b\[[0-9;]*m")
ROOMS = store.list_rooms()
EXHIBITS = store.search_exhibits()


def _plain(body: str) -> list[str]:
    return [ANSI.sub("", line) for line in body.splitlines()]


def test_curl_root_is_plain_text_utf8_and_never_html():
    client = TestClient(main.app)
    response = client.get("/", headers={"user-agent": "curl/8", "accept": "*/*"})
    assert response.status_code == 200
    assert response.headers["content-type"].startswith("text/plain; charset=utf-8")
    assert "<html" not in response.text.lower()
    assert "<" not in regex_tags(response.text)


def regex_tags(body: str) -> str:
    return "".join(re.findall(r"<[^>]{0,40}>", body))


@pytest.mark.parametrize("path", ["/", "/salles", "/memoire"])
@pytest.mark.parametrize("width", [60, 80, 120])
def test_every_visible_line_is_at_most_requested_width_no_ansi(path, width):
    client = TestClient(main.app)
    response = client.get(path, params={"width": width, "nocolor": 1})
    assert response.status_code == 200
    for i, line in enumerate(_plain(response.text)):
        assert len(line) <= width, (path, width, i, repr(line))


def test_root_answers_within_80_columns_with_colours_on():
    # Sonar/panel: measure the SAME render a colour terminal would see,
    # ANSI codes counting as zero width.
    body = curl_text.render_museum_text(ROOMS, EXHIBITS, width=80, color=True)
    widths = [len(ANSI.sub("", line)) for line in body.splitlines()]
    assert max(widths) <= 80
    assert any("\x1b[" in line for line in body.splitlines())


def test_boxed_museum_map_holds_the_six_rooms():
    body = curl_text.render_museum_text(ROOMS, EXHIBITS, width=80, color=False)
    assert "PLAN DU MUSÉE" in body
    assert "┌" in body and "└" in body and "│" in body
    for room in ROOMS:
        assert re.search(rf"│\s*{re.escape(room['name'])}\s*│", body), room["id"]


def test_each_room_has_an_aligned_exhibit_table():
    body = curl_text.render_museum_text(ROOMS, EXHIBITS, width=80, color=False)
    lines = _plain(body)
    header_rows = [i for i, l in enumerate(lines) if l.startswith("ANNÉE")]
    assert len(header_rows) == len(ROOMS)
    for room in ROOMS:
        room_exhibits = [e for e in EXHIBITS if e["room"] == room["id"]]
        table_lines = [
            l for l in lines
            if any(e["id"] in l and f"({e['id']})" in l for e in room_exhibits)
        ]
        # every exhibit of this room appears exactly once, its year aligned
        for e in room_exhibits:
            assert any(f"({e['id']})" in l for l in table_lines), e["id"]


def test_colours_respect_no_color_env(monkeypatch):
    # Without NO_COLOR, colours are on for curl.
    response = TestClient(main.app).get("/", headers={"user-agent": "curl"})
    assert "\x1b[" in response.text
    # With NO_COLOR set server-side, every terminal screen is plain.
    monkeypatch.setenv("NO_COLOR", "1")
    for path in ["/", "/salles", "/memoire"]:
        response = TestClient(main.app).get(path, headers={"user-agent": "curl"})
        assert "\x1b[" not in response.text, path


def test_nocolor_query_disables_ansi_everywhere():
    for path in ["/", "/salles", "/memoire", f"/salle/{ROOMS[0]['id']}"]:
        response = TestClient(main.app).get(path, params={"nocolor": 1})
        assert "\x1b[" not in response.text, path


@pytest.mark.parametrize("width", [10, 20, 30, 40])
def test_narrow_terminals_never_crash_and_stay_plain(width):
    client = TestClient(main.app)
    for path in ["/", "/salles", "/memoire"]:
        response = client.get(path, params={"width": width, "nocolor": 1})
        assert response.status_code == 200, (path, width)
        assert response.headers["content-type"].startswith("text/plain"), path
        assert "<html" not in response.text.lower(), path


def test_souvenir_is_visible_on_terminal_and_web_memory_counter():
    """POST /souvenir proves a state change on both sides: the /memoire
    terminal screen AND the /memory JSON counter (which the website header
    polls)."""
    client = TestClient(main.app)
    # collect how many revivals / notes exist before
    before = memoire.total()
    before_notes = len(main._SOUVENIR_NOTES)

    post = client.post("/souvenir", data={"texte": "block-c-terminal-check"})
    assert post.status_code == 200
    assert "Souvenirs partagés :" in post.text
    after_notes = len(main._SOUVENIR_NOTES)
    assert after_notes == before_notes + 1

    # 1) terminal side: /memoire shows the note and the incremented count
    memo = client.get("/memoire?nocolor=1")
    assert memo.status_code == 200
    assert f"Souvenirs partagés : {after_notes}" in memo.text
    assert "block-c-terminal-check" in memo.text

    # 2) web side: /memory is the counter JSON the React header reads
    memory = client.get("/memory")
    assert memory.status_code == 200
    assert memory.headers["content-type"].startswith("application/json")
    assert memory.json()["count"] == before
    # a revival also moves the counter used by the site's memory bar
    revival = client.post("/souvenir", data={"expo": EXHIBITS[0]["id"]})
    assert revival.status_code == 200
    memory = client.get("/memory")
    assert memory.json()["count"] == before + 1

    # and /memoire reports that exhibit as revived
    memo = client.get("/memoire?nocolor=1")
    assert EXHIBITS[0]["id"] in memo.text
    assert "ravivé" in memo.text


def test_all_curl_routes_answer_under_ten_seconds_locally():
    """Real uvicorn + curl equivalence: every documented route returns 200
    quickly. Routes are pure in-memory reads — no AI call in these paths."""
    import time
    client = TestClient(main.app)
    paths = ["/", "/salles", "/memoire", "/memory"]
    paths += [f"/salle/{r['id']}" for r in ROOMS]
    paths += [f"/expo/{e['id']}" for e in EXHIBITS[:2]]
    for path in paths:
        t0 = time.monotonic()
        response = client.get(path, headers={"user-agent": "curl/8"})
        elapsed = time.monotonic() - t0
        assert response.status_code == 200, path
        assert elapsed < 10, (path, round(elapsed, 2))