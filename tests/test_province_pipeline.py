import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.province_pipeline import build_json, output_name

CSV = ROOT / "data" / "wind_all_a_shares_20261213.csv"


class ProvincePipelineTest(unittest.TestCase):
    def test_output_name_uses_compact_date(self):
        self.assertEqual(output_name("2026-12-13"), "province_race_20261213.mp4")

    def test_output_name_rejects_invalid_date(self):
        with self.assertRaises(ValueError):
            output_name("2026/12/13")

    def test_build_json_writes_render_input(self):
        with tempfile.TemporaryDirectory() as tmp:
            json_path = Path(tmp) / "province_race.json"
            data = build_json(CSV, json_path, as_of=date(2026, 12, 13))
            self.assertEqual(len(data["years"]), 37)
            self.assertEqual(data["years"][-1]["total"], 5583)
            written = json.loads(json_path.read_text(encoding="utf-8"))
            self.assertEqual(written["asOf"], "2026-12-13")
            self.assertEqual(written["provinces"][0], "北京")


if __name__ == "__main__":
    unittest.main()
