import json
import sys
import tempfile
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.pipeline import build_json, output_name

CSV = ROOT / "data" / "wind_a_top100_amount_20261204.csv"


class PipelineTest(unittest.TestCase):
    def test_output_name_uses_compact_date(self):
        self.assertEqual(output_name("2026-12-04"), "a_share_top100_20261204.mp4")

    def test_output_name_rejects_invalid_date(self):
        with self.assertRaises(ValueError):
            output_name("2026/12/04")

    def test_build_json_writes_render_input(self):
        with tempfile.TemporaryDirectory() as tmp:
            json_path = Path(tmp) / "top100.json"
            data = build_json(CSV, json_path)
            self.assertEqual(data["count"], 100)
            written = json.loads(json_path.read_text(encoding="utf-8"))
            self.assertEqual(written["date"], "2026-12-04")
            self.assertEqual(len(written["pages"]), 10)


if __name__ == "__main__":
    unittest.main()
