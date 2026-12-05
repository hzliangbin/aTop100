import csv as csv_module
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.build_data import build

CSV = ROOT / "data" / "wind_a_top100_amount_20261204.csv"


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


class BuildDataValidationTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        with CSV.open(encoding="utf-8-sig", newline="") as f:
            cls.rows = list(csv_module.DictReader(f))

    def _build_from_rows(self, rows, fieldnames=None):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "input.csv"
            with path.open("w", encoding="utf-8-sig", newline="") as f:
                writer = csv_module.DictWriter(
                    f, fieldnames=fieldnames or list(self.rows[0].keys())
                )
                writer.writeheader()
                writer.writerows(rows)
            return build(path)

    def test_rejects_wrong_row_count(self):
        with self.assertRaises(ValueError):
            self._build_from_rows(self.rows[:-1])

    def test_rejects_duplicate_ranks(self):
        rows = [dict(row) for row in self.rows]
        rows[1]["排名"] = rows[0]["排名"]
        with self.assertRaises(ValueError):
            self._build_from_rows(rows)

    def test_rejects_missing_columns(self):
        fieldnames = [key for key in self.rows[0] if key != "涨跌幅(%)"]
        rows = [{key: row[key] for key in fieldnames} for row in self.rows]
        with self.assertRaises(ValueError):
            self._build_from_rows(rows, fieldnames)


if __name__ == "__main__":
    unittest.main()
