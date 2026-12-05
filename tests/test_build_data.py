import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.build_data import build

CSV = ROOT / "wind_a_top100_amount_20261204.csv"


class BuildDataTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build(CSV)

    def test_count_and_pages(self):
        self.assertEqual(self.data["count"], 100)
        self.assertEqual(len(self.data["pages"]), 10)
        self.assertTrue(all(len(p["stocks"]) == 10 for p in self.data["pages"]))

    def test_overview_numbers(self):
        self.assertAlmostEqual(self.data["totalAmount"], 6045.19, delta=0.01)
        self.assertEqual(self.data["upCount"], 28)
        self.assertEqual(self.data["downCount"], 72)
        self.assertAlmostEqual(self.data["top10Share"], 25.9, delta=0.05)

    def test_page_order(self):
        labels = [p["rangeLabel"] for p in self.data["pages"]]
        self.assertEqual(labels[0], "91–100")
        self.assertEqual(labels[-1], "1–10")
        self.assertEqual(
            [s["rank"] for s in self.data["pages"][0]["stocks"]],
            list(range(91, 101)),
        )
        self.assertEqual(
            [s["rank"] for s in self.data["pages"][-1]["stocks"]],
            list(range(1, 11)),
        )

    def test_all_ranks_once(self):
        ranks = sorted(s["rank"] for p in self.data["pages"] for s in p["stocks"])
        self.assertEqual(ranks, list(range(1, 101)))

    def test_fields(self):
        first = self.data["pages"][0]["stocks"][0]
        self.assertEqual(set(first), {"rank", "name", "amount", "changePct"})
        self.assertEqual(first["name"], "中国长城")
        self.assertAlmostEqual(first["amount"], 33.567, places=3)
        self.assertAlmostEqual(first["changePct"], 10.0155, places=4)


if __name__ == "__main__":
    unittest.main()
