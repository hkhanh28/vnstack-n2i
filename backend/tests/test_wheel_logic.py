import random
import unittest
from unittest.mock import patch
from uuid import uuid4

from wheel_logic import spin


class _Seq:
    """Deterministic stand-in for random.Random: yields canned choices."""

    def __init__(self, choices):
        self._choices = choices
        self._i = 0

    def choice(self, seq):
        value = self._choices[self._i % len(self._choices)]
        self._i += 1
        return value

    def choices(self, seq, weights, k=1):
        return [1]


class WheelTests(unittest.TestCase):
    def test_accumulation_and_limit(self):
        rng = random.Random(42)
        exhibits = [{"id": "a", "year": 2031}, {"id": "b", "year": 2033}]
        session = uuid4().hex
        cumulative = 0
        with patch("wheel_logic.monotonic", return_value=100) as clock:
            for _ in range(20):
                result = spin(session, exhibits, rng)
                self.assertGreaterEqual(
                    set(result),
                    {"year", "exhibit_id", "tokens_won", "tokens_total"},
                )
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

    def test_streak_jackpot_and_mise(self):
        exhibits = [{"id": "a", "year": 2031}, {"id": "b", "year": 2033}]
        session = uuid4().hex
        rng = _Seq([exhibits[0], exhibits[0], exhibits[0], exhibits[1]])

        first = spin(session, exhibits, rng)
        self.assertEqual(first["streak"], 1)
        self.assertFalse(first["jackpot"])
        self.assertNotIn("jackpot_message", first)
        self.assertEqual(first["mise"], 1)
        self.assertEqual(first["mise_budget"], 19)

        second = spin(session, exhibits, rng)
        self.assertEqual(second["year"], 2031)
        self.assertEqual(second["streak"], 2)
        self.assertTrue(second["jackpot"])
        self.assertIn("Jackpot", second["jackpot_message"])
        self.assertIn("2031", second["jackpot_message"])
        self.assertEqual(second["mise"], 2)
        self.assertEqual(second["mise_budget"], 18)

        third = spin(session, exhibits, rng)
        self.assertEqual(third["streak"], 3)
        self.assertTrue(third["jackpot"])
        self.assertEqual(third["mise"], 3)

        fourth = spin(session, exhibits, rng)
        self.assertEqual(fourth["year"], 2033)
        self.assertEqual(fourth["streak"], 1)
        self.assertFalse(fourth["jackpot"])
        self.assertEqual(fourth["mise"], 4)

    def test_invalid_inputs_raise_value_error(self):
        with self.assertRaisesRegex(ValueError, "session ID required"):
            spin("", [{"id": "a", "year": 2031}], random.Random(1))
        with self.assertRaisesRegex(ValueError, "no exhibits available"):
            spin("session", [], random.Random(1))

    def test_mise_budget_bounds(self):
        """mise never exceeds the hourly allowance of 20 spins."""
        exhibits = [{"id": "a", "year": 2031}]
        session = uuid4().hex
        rng = _Seq([exhibits[0]])
        with patch("wheel_logic.monotonic", return_value=100):
            for i in range(20):
                result = spin(session, exhibits, rng)
                self.assertEqual(result["mise"], i + 1)
                self.assertEqual(result["mise_budget"], 19 - i)



def test_idle_sessions_are_forgotten_when_the_table_is_full(monkeypatch):
    import wheel_logic
    full = {f"old-{i}": wheel_logic._Session() for i in range(5000)}
    monkeypatch.setattr(wheel_logic, "_sessions", full)
    wheel_logic.spin("fresh-visitor", [{"id": "a", "year": 2030, "room": "energy"}])
    assert list(wheel_logic._sessions) == ["fresh-visitor"]
