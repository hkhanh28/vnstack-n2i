import unittest

from timeline import build_timeline, decade_buckets


class TimelineTests(unittest.TestCase):
    def test_empty_and_one_year(self):
        self.assertEqual(build_timeline([]), {"years": [], "gaps": [], "span": []})
        self.assertEqual(decade_buckets([]), [])
        a, b = {"id": "a", "year": 2031}, {"id": "b", "year": 2031}
        self.assertEqual(build_timeline([b, a]), {
            "years": [{"year": 2031, "exhibits": [a, b]}], "gaps": [], "span": [2031, 2031],
        })

    def test_gaps_and_five_year_buckets(self):
        entries = [{"id": str(y), "year": y} for y in (2014, 2010, 2015, 2020)]
        result = build_timeline(entries)
        self.assertEqual(result["gaps"], [[2011, 2013], [2016, 2019]])
        self.assertEqual(result["span"], [2010, 2020])
        self.assertEqual([x["start"] for x in decade_buckets(entries)], [2010, 2015, 2020])
