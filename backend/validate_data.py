"""Validate brochure data. Run from the repository with python backend/validate_data.py."""

import json
import re
from collections import Counter
from pathlib import Path


_REPO = Path(__file__).resolve().parents[1]
_ROOM_IDS = {"energy", "health", "space", "society", "nature", "culture"}
_ID = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)*")


def _read(path, errors):
    try:
        return json.loads(path.read_text(encoding="utf-8"))
    except (OSError, ValueError) as exc:
        errors.append(f"{path.name}: {exc}")
        return None


def _object(value, path, errors):
    if isinstance(value, dict):
        return value
    errors.append(f"{path}: expected an object")
    return {}


def _rows(value, path, errors):
    if not isinstance(value, list):
        errors.append(f"{path}: expected a list")
        return []
    return [_object(entry, f"{path}[{i}]", errors) for i, entry in enumerate(value)]


def _strings(entry, keys, path, errors):
    for key in keys:
        if not isinstance(entry.get(key), str) or not entry[key].strip():
            errors.append(f"{path}.{key}: expected a nonempty string")


def _unique_ids(entries, path, errors):
    ids = set()
    for index, row in enumerate(entries):
        value = row.get("id")
        if not isinstance(value, str) or not _ID.fullmatch(value):
            errors.append(f"{path}[{index}].id: invalid identifier")
        elif value in ids:
            errors.append(f"{path}: duplicate id {value}")
        else:
            ids.add(value)
    return ids


def validate_data(data_dir: Path = _REPO / "backend/data",
                  public_dir: Path = _REPO / "frontend/public") -> tuple[list[str], list[str]]:
    errors, warnings = [], []
    catalogue = _object(_read(data_dir / "exhibits.json", errors), "exhibits.json", errors)
    rooms = _rows(catalogue.get("rooms"), "rooms", errors)
    exhibits = _rows(catalogue.get("exhibits"), "exhibits", errors)
    room_ids = _unique_ids(rooms, "rooms", errors)
    exhibit_ids = _unique_ids(exhibits, "exhibits", errors)
    if room_ids != _ROOM_IDS:
        errors.append("rooms: expected all six museum rooms")
    distribution, years = Counter(), {}
    for room in rooms:
        _strings(room, ("name", "description", "name_en", "description_en"), f"room {room.get('id')}", errors)
    for entry in exhibits:
        identifier, room, year = (entry.get(field) for field in ("id", "room", "year"))
        path = f"exhibit {identifier}"
        _strings(entry, ("name", "summary", "story", "impact", "fragment", "inventor", "image",
                         "name_en", "summary_en", "story_en", "impact_en", "fragment_en",
                         "audio_en", "kids_en", "description_longue_en"), path, errors)
        if not isinstance(room, str) or room not in room_ids:
            errors.append(f"{path}.room: unknown room {room!r}")
        else:
            distribution[room] += 1
        if type(year) is not int or not 2006 <= year <= 2046:
            errors.append(f"{path}.year: expected a year from 2006 to 2046")
        elif isinstance(identifier, str) and identifier in exhibit_ids:
            years[identifier] = year
        if isinstance(identifier, str) and identifier in exhibit_ids:
            if not (public_dir / "exhibits" / f"{identifier}.webp").is_file():
                warnings.append(f"{path}: missing exhibit image")
    if distribution != {room: 6 for room in _ROOM_IDS}:
        errors.append("exhibits: expected six exhibits per room")

    tour = _rows(_read(data_dir / "tour.json", errors), "tour", errors)
    quiz = _rows(_read(data_dir / "quiz.json", errors), "quiz", errors)
    glossary = _rows(_read(data_dir / "glossary.json", errors), "glossary", errors)
    _unique_ids(quiz, "quiz", errors)
    _unique_ids(glossary, "glossary", errors)
    for name, entries in (("tour", tour), ("quiz", quiz)):
        for index, entry in enumerate(entries):
            identifier = entry.get("exhibit_id")
            if not isinstance(identifier, str) or identifier not in exhibit_ids:
                errors.append(f"{name}[{index}].exhibit_id: unknown exhibit {identifier!r}")
    tour_years, tour_ids = [], set()
    for index, stop in enumerate(tour, 1):
        _strings(stop, ("narration_fr", "narration_en"), f"tour stop {index}", errors)
        if type(stop.get("order")) is not int or stop["order"] != index:
            errors.append(f"tour stop {index}: wrong order")
        identifier = stop.get("exhibit_id")
        if isinstance(identifier, str) and identifier in years:
            tour_ids.add(identifier)
            tour_years.append(years[identifier])
    if len(tour) != 10 or len(tour_ids) != 10 or tour_years != sorted(tour_years):
        errors.append("tour: expected ten distinct exhibits in chronological order")
    for item in quiz:
        path = f"quiz {item.get('id')}"
        _strings(item, ("statement_fr", "statement_en", "explanation_fr", "explanation_en"), path, errors)
        if type(item.get("answer")) is not bool:
            errors.append(f"{path}.answer: expected a boolean")
    if len(quiz) != 20:
        errors.append("quiz: expected twenty questions")
    for term in glossary:
        _strings(term, ("term_fr", "term_en", "definition_fr", "definition_en"),
                 f"glossary {term.get('id')}", errors)
    if not 25 <= len(glossary) <= 40:
        errors.append("glossary: expected 25–40 terms")

    narration = _object(_read(data_dir / "narration.json", errors), "narration", errors)
    for lang in ("fr", "en"):
        path = f"narration.{lang}"
        entry = _object(narration.get(lang), path, errors)
        prologue = entry.get("prologue")
        if (not isinstance(prologue, list) or len(prologue) != 4
                or not all(isinstance(line, str) and line.strip() for line in prologue)):
            errors.append(f"{path}.prologue: expected four nonempty scenes")
        _strings(entry, ("epilogue",), path, errors)
        for key, fields in (("milestones", ("25", "50", "75", "100")),
                            ("room_intros", sorted(_ROOM_IDS)),
                            ("empty_states", ("no_results", "offline", "error"))):
            section = _object(entry.get(key), f"{path}.{key}", errors)
            _strings(section, fields, f"{path}.{key}", errors)
    return errors, warnings


if __name__ == "__main__":
    failures, notices = validate_data()
    for notice in notices:
        print(f"Warning: {notice}")
    for failure in failures:
        print(f"Error: {failure}")
    if not failures:
        print("Museum data are valid.")
    raise SystemExit(1 if failures else 0)
