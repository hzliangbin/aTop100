import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.fetch_sina import parse_json, to_row, to_wind_code, validate


class FetchSinaTest(unittest.TestCase):
    def test_to_wind_code(self):
        self.assertEqual(to_wind_code("sh600519"), "600519.SH")
        self.assertEqual(to_wind_code("sz000001"), "000001.SZ")

    def test_parse_json_accepts_wrapped_and_plain_payloads(self):
        self.assertEqual(parse_json('/*x*/([{"a": 1}]);'), [{"a": 1}])
        self.assertEqual(parse_json('[{"a": 2}]'), [{"a": 2}])

    def test_validate_accepts_descending_amounts(self):
        items = [
            {"symbol": "sh600519", "amount": "3"},
            {"symbol": "sz000001", "amount": "2"},
        ]
        validate(items, 2, 100)

    def test_validate_rejects_unsorted_amounts(self):
        items = [
            {"symbol": "sh600519", "amount": "2"},
            {"symbol": "sz000001", "amount": "3"},
        ]
        with self.assertRaises(ValueError):
            validate(items, 2, 100)

    def test_validate_rejects_duplicates(self):
        items = [
            {"symbol": "sh600519", "amount": "3"},
            {"symbol": "sh600519", "amount": "2"},
        ]
        with self.assertRaises(ValueError):
            validate(items, 2, 100)

    def test_to_row_maps_units_and_normalizes_names(self):
        item = {
            "symbol": "sh600519",
            "name": "贵州茅台",
            "amount": "8658150000",
            "volume": "5751546",
            "turnoverratio": "0.4601",
            "changepercent": "1.8855",
            "trade": "1513",
        }
        self.assertEqual(
            to_row(14, item, "2026-12-04"),
            [
                14,
                "600519.SH",
                "贵州茅台",
                "86.5815",
                5751546,
                "0.4601",
                "1.8855",
                "1513",
                "2026-12-04",
                "新浪",
            ],
        )

    def test_to_row_normalizes_full_width_latin(self):
        item = {
            "symbol": "sz000725",
            "name": "京东方Ａ",
            "amount": "4527530000",
            "volume": "1027275377",
            "turnoverratio": "2.9204",
            "changepercent": "-5.0773",
            "trade": "4.3",
        }
        self.assertEqual(to_row(53, item, "2026-12-04")[2], "京东方A")


if __name__ == "__main__":
    unittest.main()
