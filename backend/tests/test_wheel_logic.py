import random
import unittest
from unittest.mock import patch
from uuid import uuid4

from wheel_logic import spin


class WheelTests(unittest.TestCase):
    def test_accumulation_and_limit(self):
        rng = random.Random(42)
        exhibits = [{"id": "a", "year": 2031}, {"id": "b", "year": 2033}]
        session = uuid4().hex
        cumulative = 0
        with patch("wheel_logic.monotonic", return_value=100) as clock:
            for _ in range(20):
                result = spin(session, exhibits, rng)
                self.assertEqual(set(result), {"year", "exhibit_id", "tokens_won", "tokens_total"})
                self.assertEqual(result["year"], {"a": 2031, "b": 2033}[result["exhibit_id"]])
                self.assertIn(result["tokens_won"], range(6))
                cumulative += result["tokens_won"]
                self.assertEqual(result["tokens_total"], cumulative)
            with self.assertRaisesRegex(ValueError, "spin limit reached"):
                spin(session, exhibits, rng)
            separate = spin(uuid4().hex, exhibits, rng)
            self.assertEqual(separate["tokens_won"], separate["tokens_total"])
            clock.return_value = 3700
            again = spin(session, exhibits, rng)
            self.assertEqual(again["tokens_total"], cumulative + again["tokens_won"])
