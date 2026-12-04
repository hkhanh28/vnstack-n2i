import json
from pathlib import Path


def test_bilingual_story_matches_museum_data():
    root = Path(__file__).resolve().parents[2]
    story = json.loads((root / "backend/data/story.json").read_text(encoding="utf-8"))
    catalogue = json.loads((root / "backend/data/exhibits.json").read_text(encoding="utf-8"))
    history = json.loads((root / "frontend/public/data/milestones.json").read_text(encoding="utf-8"))
    rooms = {room["id"] for room in catalogue["rooms"]}
    sources = {item["id"]: item for item in history + catalogue["exhibits"]}
    assert set(story) == {"fr", "en"}
    for locale in story.values():
        assert locale["title"] and locale["intro"]
        chapters = locale["chapters"]
        assert len(chapters) == len({chapter["id"] for chapter in chapters}) == 12
        assert [chapter["year"] for chapter in chapters] == sorted({chapter["year"] for chapter in chapters})
        assert (chapters[0]["year"], chapters[-1]["year"]) == (2006, 2046)
        assert {chapter["room_id"] for chapter in chapters} == rooms
        for chapter in chapters:
            assert 60 <= len(chapter["text"].split()) <= 90
            assert chapter["title"] and chapter["question"].count("?") == 1
            assert chapter["kind"] == ("projection" if chapter["year"] >= 2028 else "history")
            source = sources[chapter["source_id"]]
            assert (source["year"], source["room"]) == (chapter["year"], chapter["room_id"])
    for french, english in zip(story["fr"]["chapters"], story["en"]["chapters"]):
        for field in ("id", "year", "room_id", "kind", "source_id"):
            assert french[field] == english[field]
