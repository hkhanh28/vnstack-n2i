"""Extra unit tests to lift Sonar coverage on the pure-logic modules.

They exercise the branches not covered by the existing suites:
store degraded keyword mode, search one-edit/empty-prefix edges,
recommend "même inventeur" reason, and wheel error branches.
"""
import unittest
from unittest.mock import patch

from store import keyword_answer, keyword_score
from search import search, suggest
from recommend import related
from wheel_logic import spin


class StoreKeywordCoverageTests(unittest.TestCase):
    def test_keyword_score_ranks_by_match(self):
        # Choosing real titles from the catalogue guarantees a hit.
        scored = keyword_score("solar skin")
        self.assertTrue(scored)
        names = [e["name"] for _, e in scored]
        self.assertIn("Solar Skin", names)

    def test_keyword_answer_degraded_with_room_text(self):
        out = keyword_answer("solar skin", lang="fr")
        self.assertEqual(out["confidence"], "medium")
        self.assertTrue(out["answer"].startswith("Ma mémoire"))
        self.assertIn("solar-skin", out["exhibit_ids"])

    def test_keyword_answer_roomless_concatenates_names(self):
        # Choosing a real roomless query with a patched fallback that has no
        # per-room narration forces the "Je retrouve ..." concatenation.
        with patch("store._fallback", return_value={"degraded_notice": "notice",
                                                    "no_match": "rien"}):
            out = keyword_answer("solar", lang="fr")
        self.assertIn("Je retrouve", out["answer"])

    @patch("store._FALLBACK_FILE")
    def test_fallback_unreadable_uses_defaults(self, fake_file):
        fake_file.exists.return_value = True
        fake_file.read_text.side_effect = OSError("disk gone")
        # keyword_score still fires -> default notice + roomless concatenation
        out = keyword_answer("solar")
        self.assertIn("Je retrouve", out["answer"])
        self.assertEqual(out["confidence"], "low")
        out2 = keyword_answer("xxyy zzqq vvjj")
        self.assertIn("ne possède pas", out2["answer"])  # default no_match text

    @patch("store.DATA_FILE")
    def test_missing_data_file_raises(self, fake_file):
        fake_file.exists.return_value = False
        with self.assertRaises(FileNotFoundError):
            from store import _load
            _load()


class SearchEdgeCoverageTests(unittest.TestCase):
    def test_one_edit_insertion_at_end(self):
        # "Energiex" (summary) matches token "energie" via a single trailing
        # extra character -> the _one_edit prefix branch.
        items = [{"id": "s", "name": "Zzz", "summary": "Energiex",
                  "year": 2031, "room": "x"}]
        hits = search("energie", items)
        self.assertEqual([h["exhibit"]["id"] for h in hits], ["s"])

    def test_suggest_empty_or_zero_limit(self):
        items = [{"id": "a", "name": "Énergie", "year": 2031, "room": "energy"}]
        self.assertEqual(suggest("", items), [])
        self.assertEqual(suggest("ener", items, 0), [])
        self.assertEqual(suggest("   ", items), [])


class RecommendInventorCoverageTests(unittest.TestCase):
    def test_same_inventor_reason(self):
        source = {"id": "x", "room": "nature", "year": 2031, "inventor": "Ada"}
        # same inventor, different room and a nearby year (not 0) -> "même inventeur"
        other = {"id": "y", "room": "space", "year": 2033, "inventor": "Ada"}
        self.assertEqual(related("x", [source, other]), [
            {"exhibit_id": "y", "reason": "même inventeur"},
        ])


class WheelErrorCoverageTests(unittest.TestCase):
    def test_empty_session_id_raises(self):
        with self.assertRaisesRegex(ValueError, "session ID required"):
            spin("", [{"id": "a", "year": 2031}])

    def test_no_exhibits_raises(self):
        with self.assertRaisesRegex(ValueError, "no exhibits available"):
            spin("abc", [])