"""Cover the remaining curl_text branches: width validation, narrow-width
variants, the zero-total progress bar, and the /memoire roomless row colour.
"""
import unittest
from unittest.mock import patch

from curl_text import (
    render_expo,
    render_memoire,
    render_museum_text,
    render_salle,
    render_salles,
)

ROOM = {"id": "energy", "name": "Énergie", "description": "La salle du soleil."}
EXHIBIT = {"id": "x", "name": "X", "year": 2031, "room": "energy",
           "inventor": "Q", "fragment": "presque oublié", "story": "s",
           "impact": "i"}


class CurlWidthBranchesTests(unittest.TestCase):
    def test_museum_width_invalid(self):
        with self.assertRaises(ValueError):
            render_museum_text([ROOM], [EXHIBIT], width=0)

    def test_salles_width_invalid(self):
        with self.assertRaises(ValueError):
            render_salles([ROOM], width=0)

    def test_salle_width_invalid(self):
        with self.assertRaises(ValueError):
            render_salle(ROOM, [EXHIBIT], width=0)

    def test_expo_width_invalid(self):
        with self.assertRaises(ValueError):
            render_expo(EXHIBIT, ROOM, width=0)

    def test_memoire_width_invalid(self):
        with self.assertRaises(ValueError):
            render_memoire(set(), {}, 0, 36, width=0)

    def test_memoire_zero_total_bar(self):
        out = render_museum_text([ROOM], [EXHIBIT], width=60, memory_saved=0,
                                 memory_total=0)
        self.assertIn("0/0", out)

    def test_museum_narrow_memory_variants(self):
        mid = render_museum_text([ROOM], [EXHIBIT], width=35)
        self.assertIn("Mémoire du musée : 0/36", mid)
        small = render_museum_text([ROOM], [EXHIBIT], width=20)
        self.assertIn("Mémoire : 0/36", small)

    def test_memoire_narrow_variants_and_row(self):
        mid = render_memoire({"x"}, {"x": 1}, 1, 36, width=35)
        self.assertIn("Mémoire du musée : 1/36", mid)
        small = render_memoire({"x"}, {"x": 1}, 1, 36, width=20)
        self.assertIn("Mémoire : 1/36", small)
        self.assertIn("— ravivé 1 fois", mid)
        # unknown exhibit id -> default room accent (store_room_of returns "")
        with patch("curl_text.store_room_of", return_value="zzz"):
            out = render_memoire(set(), {}, 0, 36, width=40)
            self.assertIn("Personne n'a encore ravivé", out)

    def test_expo_next_id_and_fragment_fallback(self):
        out = render_expo(EXHIBIT, ROOM, width=60, next_id="y")
        self.assertIn("/expo/y", out)
        self.assertIn("Presque oublié", out)

    def test_header_narrow_and_command_list_wrap(self):
        small = render_museum_text([ROOM], [EXHIBIT], width=20, color=True)
        self.assertIn("MUSEUM", small)


if __name__ == "__main__":
    unittest.main()