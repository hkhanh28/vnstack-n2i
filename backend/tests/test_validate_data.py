"""Cover validate_data error branches and its CLI entry point (no network)."""
import json
import subprocess
import sys
from pathlib import Path

from validate_data import validate_data

_REPO = Path(__file__).resolve().parents[2]


def _broken_data_dir(tmp_path: Path) -> Path:
    """A minimal catalogue that trips every validation error branch."""
    data = tmp_path / "data"
    public = tmp_path / "public"
    data.mkdir()
    public.mkdir()
    (data / "exhibits.json").write_text(
        json.dumps({
            "rooms": [{"id": "energy", "name": 42}],  # name not a string
            "exhibits": [
                {
                    "id": "BAD ID",          # invalid identifier
                    "room": "mars",          # unknown room
                    "year": 1999,            # out of range
                    "name": "x",
                },
                {"id": "a", "room": "energy", "year": 2031, "name": "ok"},
                {"id": "a", "room": "energy", "year": 2032, "name": "dupe"},  # duplicate id
            ],
        }),
        encoding="utf-8",
    )
    (data / "tour.json").write_text(json.dumps([{"order": 2}]), encoding="utf-8")
    (data / "quiz.json").write_text(json.dumps([{"answer": "oui"}]), encoding="utf-8")
    (data / "glossary.json").write_text(json.dumps({"x": 1}), encoding="utf-8")  # not a list
    (data / "narration.json").write_text(
        json.dumps({"fr": [1, 2]}),  # not an object
        encoding="utf-8",
    )
    return data


def test_validate_data_reports_broken_files(tmp_path):
    data = _broken_data_dir(tmp_path)
    errors, warnings = validate_data(data, tmp_path / "public")
    joined = "\n".join(errors)
    assert joined, "the broken catalogue must produce errors"
    assert "expected an object" in joined or "expected a list" in joined
    assert "nonempty string" in joined
    assert "invalid identifier" in joined
    assert "duplicate id a" in joined
    assert "unknown room" in joined
    assert "expected a year" in joined
    assert "wrong order" in joined
    assert "expected a boolean" in joined
    assert "prologue: expected four nonempty scenes" in joined
    assert "expected all six museum rooms" in joined
    assert "expected six exhibits per room" in joined
    assert "expected twenty questions" in joined
    assert "expected 25–40 terms" in joined


def test_validate_data_read_errors(tmp_path):
    """A missing / unreadable file yields a read error, never a crash."""
    data = tmp_path / "data"
    data.mkdir()
    (data / "exhibits.json").write_text("not json {", encoding="utf-8")
    errors, _ = validate_data(data, tmp_path / "public")
    assert any("exhibits.json" in e for e in errors)


def test_validate_data_cli_main_on_real_data():
    """python backend/validate_data.py exits 0 on the real catalogue."""
    result = subprocess.run(
        [sys.executable, str(_REPO / "backend" / "validate_data.py")],
        capture_output=True,
        text=True,
        timeout=60,
    )
    assert result.returncode == 0, result.stdout + result.stderr
    assert "Museum data are valid." in result.stdout
