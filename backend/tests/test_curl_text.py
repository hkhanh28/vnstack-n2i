import unittest

from curl_text import is_curl_request, render_museum_text
from store import list_rooms, search_exhibits


class CurlTextTests(unittest.TestCase):
    def test_request_headers(self):
        for agent, accept, expected in [
            ("CuRL/8", "text/html", True),
            ("Mozilla/5.0", "application/xhtml+xml, TEXT/HTML", False),
            (None, "text/html", False),
            ("Mozilla/5.0", "application/json", True),
            ("wget", "*/*", True),
            (None, None, True),
        ]:
            with self.subTest(agent=agent, accept=accept):
                self.assertEqual(is_curl_request(agent, accept), expected)

    def test_catalogue_room_membership_and_order(self):
        rooms, exhibits = list_rooms(), search_exhibits()
        output = render_museum_text(rooms, exhibits)
        self.assertLessEqual(max(map(len, output.splitlines())), 80)
        sections = output.split("\n\n")
        self.assertIn("Bienvenue", sections[0])
        self.assertIn("/exhibits/{id}", sections[-1])
        self.assertEqual(len(sections), len(rooms) + 2)
        for room, section in zip(rooms, sections[1:-1]):
            self.assertEqual(section.splitlines()[0], room["name"])
            normalized = " ".join(section.split())
            for item in exhibits:
                entry = f"{item['year']} {item['name']} ({item['id']})"
                self.assertEqual(entry in normalized, item["room"] == room["id"])

    def test_wrap_long_words_and_empty_rooms(self):
        rooms = [{"id": "art", "name": "Art", "description": "A" * 100}]
        output = render_museum_text(rooms, [], width=24)
        self.assertLessEqual(max(map(len, output.splitlines())), 24)
        self.assertIn("\nArt\n", output)
