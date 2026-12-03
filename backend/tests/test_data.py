import json
import re
import unittest
from collections import Counter
from pathlib import Path


CATALOGUE = Path(__file__).resolve().parents[1] / "data" / "exhibits.json"
ROOMS = {"energy", "health", "space", "society", "nature", "culture"}


class CatalogueTests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.catalogue = json.loads(CATALOGUE.read_text(encoding="utf-8"))

    def test_room_collection(self):
        rooms = self.catalogue["rooms"]
        self.assertEqual(len(rooms), 6)
        self.assertEqual({room["id"] for room in rooms}, ROOMS)
        for room in rooms:
            self.assertTrue(room["name"].strip())
            self.assertTrue(room["description"].strip())

    def test_exhibit_distribution(self):
        exhibits = self.catalogue["exhibits"]
        self.assertEqual(len(exhibits), 36)
        self.assertEqual(len({entry["id"] for entry in exhibits}), 36)
        self.assertEqual(Counter(entry["room"] for entry in exhibits),
                         {room: 6 for room in ROOMS})

    def test_exhibit_records(self):
        for entry in self.catalogue["exhibits"]:
            with self.subTest(exhibit=entry["id"]):
                self.assertIsNotNone(re.fullmatch(r"[a-z0-9]+(?:-[a-z0-9]+)*", entry["id"]))
                self.assertIs(type(entry["year"]), int)
                self.assertTrue(2006 <= entry["year"] <= 2046)
                for key in ("name", "summary", "story", "inventor", "impact"):
                    self.assertTrue(entry[key].strip(), key)
                self.assertEqual(entry["image"], f"/img/{entry['id']}.svg")
