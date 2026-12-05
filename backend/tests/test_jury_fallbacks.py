"""Jury demo questions: the 3 /curator/ask examples in degraded mode.

Each of the three jury buttons must give a sensible, honest answer when the
AI is unavailable (no key / cap reached). The degraded path is driven by the
curated "queries" entries in backend/data/fallback_answers.json.

No real network call happens: has_key is forced to False, so the provider is
never reached.
"""
import pytest
from fastapi.testclient import TestClient

import ai_client
import store
from main import app

client = TestClient(app)

JURY_QUESTIONS = [
    "Quel objet permet de cuisiner avec la chaleur du soleil ?",
    "Combien de familles utilisent le four du soir à Fès ?",
    "Connaissez-vous le téléporteur de Lyon ?",
]


@pytest.fixture(autouse=True)
def _no_ai(monkeypatch):
    """Degraded mode for every test: no key, clean counters."""
    monkeypatch.setattr(ai_client, "has_key", lambda: False)
    ai_client._minute_buckets.clear()
    ai_client._calls_today = 0
    ai_client._day_key = None
    yield
    ai_client._minute_buckets.clear()


# --------------------------------------------------------------------------- #
# The three jury questions over HTTP (degraded mode)
# --------------------------------------------------------------------------- #

def test_jury_normal_question_four_du_soir():
    """(a) Normal question: answers the real exhibit with its sources."""
    r = client.post("/curator/ask", json={"question": JURY_QUESTIONS[0]})
    assert r.status_code == 200
    body = r.json()
    assert body["degraded"] is True
    assert body["confidence"] == "high"
    assert body["exhibit_ids"] == ["four-du-soir"]
    assert "four du soir" in body["answer"]
    assert "solaire" in body["answer"]


def test_jury_uncertainty_question_partial_answer():
    """(b) Uncertainty question: the guide flags what the data does not say."""
    r = client.post("/curator/ask", json={"question": JURY_QUESTIONS[1]})
    assert r.status_code == 200
    body = r.json()
    assert body["degraded"] is True
    assert body["confidence"] == "low"
    assert body["exhibit_ids"] == ["four-du-soir"]
    assert "aucun chiffre" in body["answer"]
    assert "je ne peux pas confirmer" in body["answer"].lower()


def test_jury_trap_question_honest_refusal():
    """(c) Trap: nothing in the catalogue — the guide refuses to invent."""
    r = client.post("/curator/ask", json={"question": JURY_QUESTIONS[2]})
    assert r.status_code == 200
    body = r.json()
    assert body["degraded"] is True
    assert body["confidence"] == "low"
    assert body["exhibit_ids"] == []
    assert "aucune fiche" in body["answer"]
    assert "téléporteur" not in body["answer"]  # never echoes the invention


@pytest.mark.parametrize("question, confidence, ids", [
    ("Which object lets you cook with the heat of the sun?", "high", ["four-du-soir"]),
    ("How many families use the Evening Oven in Fez?", "low", ["four-du-soir"]),
    ("Do you know the Lyon teleporter?", "low", []),
])
def test_english_jury_questions_get_the_curated_english_answer(question, confidence, ids):
    """The English buttons send English wording; it must hit the same curated answers."""
    r = client.post("/curator/ask", json={"question": question, "lang": "en"})
    body = r.json()
    assert r.status_code == 200 and body["degraded"] is True
    assert body["confidence"] == confidence
    assert body["exhibit_ids"] == ids
    assert "teleporter" not in body["answer"].lower()


def test_jury_questions_are_absent_from_the_catalogue():
    """The trap is a real trap: no exhibit mentions a teleporter or Lyon."""
    assert not any(
        "téléport" in e["name"].lower() or "téléport" in e["summary"].lower()
        for e in store.EXHIBITS
    )


# --------------------------------------------------------------------------- #
# Direct store-level checks: curated matching and fall-through
# --------------------------------------------------------------------------- #

def test_curated_query_matching_is_accent_and_case_insensitive():
    out = store.keyword_answer("  quel OBJET permet de cuisiner avec la chaleur du soleil ? ")
    assert out["confidence"] == "high"
    assert out["exhibit_ids"] == ["four-du-soir"]


def test_non_curated_question_falls_through_to_keyword_scoring():
    """Questions not in the curated list keep the old keyword path."""
    out = store.keyword_answer("solar skin")
    assert out["exhibit_ids"] == ["solar-skin"]
    assert "Solar Skin" in out["answer"]


def test_curated_entry_confidence_and_ids_are_sanitized(monkeypatch):
    """A bad curated entry (invalid confidence, unknown ids) degrades safely."""
    fb = store._fallback("fr")
    fb["queries"] = [{
        "q": "question fantôme",
        "a": "réponse",
        "confidence": "absurde",
        "exhibit_ids": ["inconnu", "four-du-soir", 42],
    }]
    monkeypatch.setattr(store, "_fallback", lambda lang="fr": fb)
    out = store.keyword_answer("question fantôme")
    assert out["confidence"] == "low"
    assert out["exhibit_ids"] == ["four-du-soir"]


def test_fallback_without_queries_key_still_works(monkeypatch):
    fb = store._fallback("fr")
    fb.pop("queries", None)
    monkeypatch.setattr(store, "_fallback", lambda lang="fr": fb)
    out = store.keyword_answer("solar skin")
    assert out["exhibit_ids"] == ["solar-skin"]
