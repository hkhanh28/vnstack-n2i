"""Task #2: preserve words/columns and accept the documented visitor note."""
import shlex

import pytest
from fastapi.testclient import TestClient

import curl_text
import main
import memoire
import store


@pytest.fixture(autouse=True)
def clean_memory(monkeypatch):
    monkeypatch.delenv("NO_COLOR", raising=False)
    monkeypatch.setenv("TERM", "xterm-256color")
    monkeypatch.setattr(main, "_SOUVENIR_NOTES", [])
    memoire.reset()
    yield
    memoire.reset()


@pytest.mark.parametrize("width", [60, 80, 120])
@pytest.mark.parametrize("color", [False, True])
def test_salles_preserves_description_words_and_column(width, color):
    for room in store.list_rooms():
        output = curl_text.render_salles([room], width=width, color=color)
        lines = curl_text.strip_ansi(output).splitlines()
        assert all(len(line) <= width for line in lines)
        assert len(lines[0]) == width  # 120 must not silently become 80.
        first = next(i for i, line in enumerate(lines) if line.startswith(room["name"].upper()))
        end = next(i for i in range(first + 1, len(lines)) if lines[i].startswith("Suivant :"))
        rows = lines[first:end]
        column = rows[0].index(room["description"].split()[0])
        assert " ".join(row[column:].strip() for row in rows) == room["description"]
        for row in rows[1:]:
            assert row[:column] == " " * column
            assert row[column] != " "


@pytest.mark.parametrize("width", [60, 80, 120])
@pytest.mark.parametrize("color", [False, True])
def test_request_width_applies_to_every_terminal_screen(width, color):
    client = TestClient(main.app)
    paths = ["/", "/salles", "/memoire"]
    paths += [f"/salle/{room['id']}" for room in store.list_rooms()]
    paths += [f"/expo/{ex['id']}" for ex in store.EXHIBITS]
    for path in paths:
        response = client.get(path, params={"width": width, **({} if color else {"nocolor": 1})})
        assert response.status_code == 200
        assert ("\x1b[" in response.text) == color
        lines = curl_text.strip_ansi(response.text).splitlines()
        assert max(map(len, lines)) <= width, (path, width)
        assert len(lines[0]) == width
        if path.startswith("/expo/"):
            exhibit = store.get_exhibit(path.removeprefix("/expo/"))
            normalized = " ".join(lines)
            for key in ["story", "impact"]:
                assert " ".join(exhibit[key].split()) in normalized


def test_wrapping_strips_ansi_before_measuring_and_keeps_hyphens():
    text = "Énergie marémotrice rendez-vous électricité"
    wrapped = curl_text.wrap(f"\x1b[31m{text}\x1b[0m", 16)
    assert " ".join(wrapped) == text
    assert all(len(line) <= 16 for line in wrapped)
    assert "rendez-vous" in wrapped
    assert curl_text.wrap("indivisible" * 12, 60) == ["indivisible" * 12]


@pytest.mark.parametrize("width", [60, 80])
def test_souvenir_reply_fits_the_requested_width(width):
    response = TestClient(main.app).post(
        f"/souvenir?width={width}&nocolor=1",
        data={"expo": "solar-skin"},
        headers={"User-Agent": "curl/8", "X-Museum-Origin": "https://vnstack-n2i.vercel.app"},
    )
    assert response.status_code == 200
    assert max(map(len, response.text.splitlines())) <= width


@pytest.mark.parametrize("width", [1, 40, 59])
def test_narrow_widths_get_the_intact_60_column_layout(width):
    response = TestClient(main.app).get("/", params={"width": width, "nocolor": 1})
    lines = response.text.splitlines()
    assert len(lines[0]) == 60
    assert max(map(len, lines)) <= 60


def test_width_defaults_to_80():
    response = TestClient(main.app).get("/salles?nocolor=1")
    assert len(response.text.splitlines()[0]) == 80


@pytest.mark.parametrize("width", ["", "oops", "0", "-1", "501"])
def test_invalid_width_returns_readable_error(width):
    response = TestClient(main.app).get("/salles", params={"width": width})
    assert response.status_code == 400
    assert "largeur" in response.json()["error"]


def test_documented_command_stores_notes_visible_to_another_visitor():
    client = TestClient(main.app)
    help_text = client.get("/?nocolor=1").text
    command = next(line for line in help_text.splitlines() if line.startswith("curl -s -X POST"))
    args = shlex.split(command)
    url = args[args.index("POST") + 1]
    body = args[args.index("-d") + 1]
    assert url == "http://testserver/souvenir"
    assert body == "texte=bonjour"
    before = len(main._SOUVENIR_NOTES)
    for count in range(before + 1, before + 3):
        response = client.post(url, content=body, headers={"Content-Type": "application/x-www-form-urlencoded"})
        assert response.status_code == 200
        assert response.headers["content-type"].startswith("text/plain")
        assert f"Souvenirs partagés : {count}" in response.text
        assert len(main._SOUVENIR_NOTES) == count
    memory = TestClient(main.app).get("/memoire?nocolor=1").text
    assert "Souvenirs partagés : 2" in memory
    assert memory.splitlines().count("bonjour") == 2


@pytest.mark.parametrize("data", [{}, {"texte": ""}, {"texte": " \t\r\n "}])
def test_blank_notes_return_400_without_changing_state(data):
    response = TestClient(main.app).post("/souvenir", data=data)
    assert response.status_code == 400
    assert "Écrivez" in response.text
    assert main._SOUVENIR_NOTES == []


def test_long_note_is_truncated_to_280_characters():
    note = "é" * 279 + "àfin"
    response = TestClient(main.app).post("/souvenir", data={"texte": note})
    assert response.status_code == 200
    assert main._SOUVENIR_NOTES == [note[:280]]


@pytest.mark.parametrize("payload", ["\x1b[31mbonjour\x1b[0m", "\x1b[2J\x1b[Hbonjour", "\x1b]0;title\x07bonjour", "\x9b31mbonjour", "bonjour\r\n\x08\x00"])
def test_note_controls_cannot_reach_another_visitors_terminal(payload):
    client = TestClient(main.app)
    response = client.post("/souvenir", data={"texte": payload})
    assert response.status_code == 200
    stored = main._SOUVENIR_NOTES[0]
    assert not any(ord(char) < 32 or 127 <= ord(char) <= 159 for char in stored)
    memory = client.get("/memoire?nocolor=1").text
    assert "bonjour" in memory
    assert "\x1b" not in memory
    assert "\x9b" not in memory
    assert "\x07" not in memory


def test_note_posts_keep_existing_rate_limit(monkeypatch):
    monkeypatch.setattr(memoire, "POSTS_PER_MIN", 1)
    client = TestClient(main.app)
    assert client.post("/souvenir", data={"texte": "premier"}).status_code == 200
    assert client.post("/souvenir", data={"texte": "second"}).status_code == 429
    assert main._SOUVENIR_NOTES == ["premier"]


@pytest.mark.parametrize("path", ["/expo/%1b%5b31mx", "/salle/%1b%5b31mx"])
def test_unknown_ids_cannot_inject_terminal_codes(path):
    # The id comes from the URL and is echoed in the 404 text: an ESC byte
    # there must be shown, not sent to the visitor's terminal.
    response = TestClient(main.app).get(path, headers={"User-Agent": "curl/8.5.0"})
    assert response.status_code == 404
    assert "\x1b[31mx" not in response.text
    assert "\\x1b[31mx" in response.text


def test_souvenir_replies_end_with_a_newline_and_the_next_command():
    client = TestClient(main.app)
    headers = {"User-Agent": "curl/8", "X-Museum-Origin": "https://vnstack-n2i.vercel.app"}
    for data in ({"expo": "solar-skin"}, {"texte": "bonjour"}):
        text = client.post("/souvenir", data=data, headers=headers).text
        assert text.endswith("\n")
        assert "Suivant : curl -s https://vnstack-n2i.vercel.app/memoire" in text


def test_notes_are_bounded_and_memoire_shows_the_latest_ten(monkeypatch):
    monkeypatch.setattr(main, "MAX_SOUVENIR_NOTES", 5)
    client = TestClient(main.app)
    for i in range(12):
        client.post("/souvenir", data={"texte": f"note-{i:02d}"})
    assert main._SOUVENIR_NOTES == [f"note-{i:02d}" for i in range(7, 12)]
    monkeypatch.setattr(main, "_SOUVENIR_NOTES", [f"n{i:02d}" for i in range(15)])
    screen = client.get("/memoire?nocolor=1").text
    assert "n04" not in screen and "n05" in screen and "n14" in screen
