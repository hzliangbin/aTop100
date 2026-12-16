import csv as csv_module
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.build_province_data import (
    PROVINCES,
    PROVINCE_MAP,
    build,
    normalize_province,
    snapshot_counts,
)

CSV = ROOT / "data" / "wind_all_a_shares_20261213.csv"


class RealDataTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build(CSV, as_of=date(2026, 12, 13))

    def test_years_are_contiguous(self):
        years = [y["year"] for y in self.data["years"]]
        self.assertEqual(years, list(range(1990, 2027)))

    def test_totals_match_known_history(self):
        totals = {y["year"]: y["total"] for y in self.data["years"]}
        self.assertEqual(totals[1990], 9)
        self.assertEqual(totals[2000], 1060)
        self.assertEqual(totals[2010], 2041)
        self.assertEqual(totals[2026], 5583)

    def test_2013_ipo_pause_is_preserved(self):
        totals = {y["year"]: y["total"] for y in self.data["years"]}
        self.assertLess(totals[2013], totals[2012])

    def test_every_year_has_all_31_provinces_and_sums(self):
        self.assertEqual(len(PROVINCES), 31)
        for year in self.data["years"]:
            self.assertEqual(sorted(year["counts"]), sorted(PROVINCES))
            self.assertEqual(sum(year["counts"].values()), year["total"])

    def test_1990_counts(self):
        year = self.data["years"][0]
        self.assertEqual(year["counts"]["上海"], 4)
        self.assertEqual(year["counts"]["广东"], 2)
        self.assertEqual(year["counts"]["北京"], 0)

    def test_2026_top_five(self):
        counts = self.data["years"][-1]["counts"]
        top = sorted(PROVINCES, key=lambda p: (-counts[p], PROVINCES.index(p)))[:5]
        self.assertEqual(
            [(p, counts[p]) for p in top],
            [("广东", 910), ("浙江", 756), ("江苏", 743), ("北京", 483), ("上海", 449)],
        )

    def test_all_raw_provinces_map(self):
        with CSV.open(encoding="utf-8-sig", newline="") as f:
            raw = {row["注册地省份"] for row in csv_module.DictReader(f)}
        self.assertTrue(raw)
        for value in raw:
            self.assertIn(normalize_province(value), PROVINCES)
        self.assertEqual(len(PROVINCE_MAP), len(set(PROVINCE_MAP.values())) + 0)


class BoundaryTest(unittest.TestCase):
    FIELDNAMES = ["证券代码", "证券简称", "上市日期", "退市日期", "注册地省份"]

    def _build(self, rows):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "input.csv"
            with path.open("w", encoding="utf-8-sig", newline="") as f:
                writer = csv_module.DictWriter(f, fieldnames=self.FIELDNAMES)
                writer.writeheader()
                writer.writerows(rows)
            return build(path, as_of=date(2026, 12, 13))

    def test_year_end_boundaries(self):
        rows = [
            {"证券代码": "000001.SZ", "证券简称": "A", "上市日期": "2000-12-31", "退市日期": "", "注册地省份": "广东省"},
            {"证券代码": "000002.SZ", "证券简称": "B", "上市日期": "2001-01-01", "退市日期": "", "注册地省份": "广东省"},
            {"证券代码": "000003.SZ", "证券简称": "C", "上市日期": "1995-01-01", "退市日期": "2001-01-01", "注册地省份": "广东省"},
            {"证券代码": "000004.SZ", "证券简称": "D", "上市日期": "1995-01-01", "退市日期": "2000-12-31", "注册地省份": "广东省"},
        ]
        data = self._build(rows)
        counts = {y["year"]: y["counts"]["广东"] for y in data["years"]}
        self.assertEqual(counts[2000], 2)  # A + C
        self.assertEqual(counts[2001], 2)  # A + B

    def test_unknown_province_raises(self):
        rows = [
            {"证券代码": "000001.SZ", "证券简称": "A", "上市日期": "2000-01-01", "退市日期": "", "注册地省份": "火星省"},
        ]
        with self.assertRaises(ValueError):
            self._build(rows)


class SnapshotTest(unittest.TestCase):
    def test_snapshot_keeps_all_provinces_including_zero(self):
        rows = [
            {"code": "1", "name": "A", "listed": date(2000, 1, 1), "delisted": None, "province": "北京"},
        ]
        counts = snapshot_counts(rows, date(2000, 12, 31))
        self.assertEqual(counts["北京"], 1)
        self.assertEqual(counts["青海"], 0)
        self.assertEqual(len(counts), 31)


if __name__ == "__main__":
    unittest.main()
