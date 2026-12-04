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
        self.assertIn("MUSEUM", output)
        self.assertIn("Tout semble s'effacer.", output)
        # one section per room, each starting with the room name
        room_names = {room["name"] for room in rooms}
        room_sections = [s for s in output.split("\n\n")
                         if s.splitlines() and s.splitlines()[0] in room_names]
        self.assertEqual(len(room_sections), len(rooms))
        for room, section in zip(rooms, room_sections):
            self.assertEqual(section.splitlines()[0], room["name"])
            normalized = " ".join(section.split())
            for item in exhibits:
                entry = f"{item['year']} {item['name']} ({item['id']})"
                self.assertEqual(entry in normalized, item["room"] == room["id"])
        self.assertIn("/exhibits/{id}", output)

    def test_keep_long_words_and_empty_rooms(self):
        rooms = [{"id": "art", "name": "Art", "description": "A" * 100}]
        output = render_museum_text(rooms, [], width=24)
        # A word wider than the terminal must remain intact (task #2).
        self.assertIn("A" * 100, output.splitlines())
        self.assertIn("\nArt\n", output)
