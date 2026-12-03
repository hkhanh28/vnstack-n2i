import unittest

from search import normalize, search, suggest


class SearchTests(unittest.TestCase):
    def setUp(self):
        self.items = [
            {"id": "a", "name": "Énergie", "name_en": "Energy", "year": 2031, "room": "energy"},
            {"id": "b", "name": "Énergie du soir", "year": 2035, "room": "energy"},
            {"id": "c", "name": "Capteur", "summary": "Énergie du soleil", "year": 2034, "room": "nature"},
        ]

    def ids(self, query, **kwargs):
        return [r["exhibit"]["id"] for r in search(query, self.items, **kwargs)]

    def test_accents_case_ranking_and_typo(self):
        self.assertEqual(normalize(" ÉNERGIE-du  soir!"), "energie du soir")
        self.assertEqual(self.ids("ENERGIE"), ["a", "b", "c"])
        self.assertEqual(self.ids("énerg"), ["a", "b"])
        self.assertEqual(self.ids("enrgie"), ["a", "b", "c"])
        self.assertEqual(self.ids("energy", lang="en"), ["a"])

    def test_and_filter_year_and_invalid_queries(self):
        self.assertEqual(self.ids("énergie soir"), ["b"])
        self.assertEqual(self.ids("énergie", room="nature"), ["c"])
        self.assertEqual(self.ids("2031"), ["a"])
        self.assertEqual(self.ids("2030-2034"), ["a", "c"])
        for query in ("", "🤔", "a" * 10000, "../../etc/passwd"):
            self.assertEqual(self.ids(query), [])

    def test_suggest(self):
        self.assertIn("Énergie", suggest("ener", self.items))
        self.assertEqual(suggest("203", self.items, 2), ["2031", "2034"])
