"""Select quiz questions and check answers against the museum catalogue."""

import json
from functools import lru_cache
from pathlib import Path


@lru_cache(maxsize=1)
def _questions() -> dict:
    source = Path(__file__).with_name("data") / "quiz.json"
    return {entry["id"]: entry for entry in json.loads(source.read_text(encoding="utf-8"))}


def next_question(rng, asked_ids=(), lang: str = "fr") -> dict | None:
    seen = set(asked_ids)
    remaining = [entry for key, entry in _questions().items() if key not in seen]
    if not remaining:
        return None
    entry = rng.choice(remaining)
    field = "statement_en" if lang == "en" else "statement_fr"
    return {"id": entry["id"], "statement": entry[field], "exhibit_id": entry["exhibit_id"]}


def check_answer(id: str, answer: bool, lang: str = "fr") -> dict:
    if type(answer) is not bool:
        raise ValueError("answer must be a boolean")
    entry = _questions()[id]
    correct = answer is entry["answer"]
    field = "explanation_en" if lang == "en" else "explanation_fr"
    return {"correct": correct, "explanation": entry[field], "tokens_won": 2 if correct else 0}
