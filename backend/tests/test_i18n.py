import unittest

from i18n import localize, pick_language


class LanguageTests(unittest.TestCase):
    def test_header_order_and_quality(self):
        examples = {
            "en-US,en;q=0.9,fr;q=0.8": "en",
            "EN;q=0.2, fr-CA;q=0.8": "fr",
            "en;q=0, *;q=0.9": "fr",
            "fr;q=0, *;q=0.9": "en",
            "es, en;q=garbage": "fr",
            "en;q=1.1, fr": "fr",
            "en??": "fr",
            "": "fr",
        }
        for header, expected in examples.items():
            with self.subTest(header=header):
                self.assertEqual(pick_language(header), expected)
        self.assertEqual(pick_language(None), "fr")

    def test_explicit_language(self):
        self.assertEqual(pick_language("en", " FR "), "fr")
        self.assertEqual(pick_language("fr", "en"), "en")
        self.assertEqual(pick_language("en", "de"), "en")

    def test_localize_has_independent_data_and_french_fallback(self):
        source = {"name": "La lampe", "name_en": "The lamp", "story": "Une histoire.",
                  "story_en": " ", "summary": "Une lampe.", "extra": ["a"]}
        result = localize(source, "en")
        self.assertEqual(result["name"], "The lamp")
        self.assertEqual(result["story"], "Une histoire.")
        self.assertEqual(result["summary"], "Une lampe.")
        result["extra"].append("b")
        self.assertEqual(source["extra"], ["a"])
        self.assertEqual(source["name"], "La lampe")
        self.assertEqual(localize(source, "fr"), source)
        self.assertIsNot(localize(source, "fr"), source)
