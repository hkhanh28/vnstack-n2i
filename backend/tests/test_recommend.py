import unittest

from recommend import related


class RelatedTests(unittest.TestCase):
    def test_basics(self):
        source = {"id": "home", "room": "nature", "year": 2031}
        a = dict(source, id="a")
        z = dict(source, id="z")
        self.assertEqual(related("home", [source]), [])
        self.assertEqual(related("missing", [a, z]), [])
        results = [{"exhibit_id": item, "reason": "même salle"} for item in ("a", "z")]
        self.assertEqual(related("home", [source, z, a]), results)
        self.assertEqual(related("home", [a, z, source]), results)
