import unittest

from glossary import annotate


class GlossaryTests(unittest.TestCase):
    def test_exact_text_and_first_occurrence(self):
        glossary = [{"id": "reef", "term_fr": "récif", "term_en": "coral reef"}]
        text = "Antirécif, RÉCIF puis récif. Coral reef ailleurs."
        spans = annotate(text, glossary)
        self.assertEqual("".join(span["text"] for span in spans), text)
        self.assertEqual([span["text"] for span in spans if span["term"]], ["RÉCIF"])

    def test_phrase_does_not_cross_sentences(self):
        glossary = [{"id": "reef", "term_fr": "récif", "term_en": "coral reef"}]
        text = "Coral. Reef? A CORAL reef."
        self.assertEqual([s["text"] for s in annotate(text, glossary) if s["term"]], ["CORAL reef"])
