import csv
import io
import json
import unittest
from xml.etree import ElementTree

from exports import to_csv, to_ics, to_json_ld, to_markdown, to_rss, to_sitemap


class ExportsTests(unittest.TestCase):
    def test_round_trips(self):
        name = 'L’objet & <verre> "rouge",\nbleu'
        exhibit = {"id": "objet", "name": name, "year": 2040, "room": "culture", "summary": name}
        items = [exhibit]
        url = "https://example.test"
        self.assertEqual(next(csv.DictReader(io.StringIO(to_csv(items))))["name"], name)
        self.assertEqual(ElementTree.fromstring(to_rss(items, url)).findtext("channel/item/title"), name)
        sitemap = ElementTree.fromstring(to_sitemap(items, [], url))
        self.assertEqual(sitemap.findtext(".//{*}loc"), f"{url}/")
        self.assertEqual(json.loads(to_json_ld(exhibit, url))["name"], name)
        self.assertIn("## Culture", to_markdown(items))
        self.assertIn("DTSTART;VALUE=DATE:20400101\r\n", to_ics(items))
        self.assertIn("\\,\\nbleu", to_ics(items))

    def test_ics_folding_uses_utf8_octets(self):
        content = to_ics([{"id": "long", "name": "é" * 100, "year": 2020}])
        self.assertTrue(all(len(line.encode("utf-8")) <= 75 for line in content.splitlines()))
        self.assertIn("SUMMARY:" + "é" * 100, content.replace("\r\n ", ""))
