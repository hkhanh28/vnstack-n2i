import random
import unittest

from quiz_logic import check_answer, next_question


class QuizTests(unittest.TestCase):
    def test_no_answer_leak_or_repeats(self):
        rng = random.Random(9)
        asked = set()
        for _ in range(20):
            entry = next_question(rng, asked, lang="en")
            self.assertEqual(set(entry), {"id", "statement", "exhibit_id"})
            self.assertNotIn(entry["id"], asked)
            asked.add(entry["id"])
        self.assertIsNone(next_question(rng, asked))

    def test_correct_false_and_wrong(self):
        self.assertEqual(check_answer("q1", True)["tokens_won"], 2)
        self.assertEqual(check_answer("q1", False)["tokens_won"], 0)
        self.assertTrue(check_answer("q2", False)["correct"])
        self.assertNotEqual(check_answer("q1", True)["explanation"],
                            check_answer("q1", True, lang="en")["explanation"])
        with self.assertRaises(KeyError):
            check_answer("missing", True)
        with self.assertRaises(ValueError):
            check_answer("q1", "true")
