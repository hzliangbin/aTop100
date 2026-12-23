import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path
from unittest import mock

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts import nev_ranking_pipeline as pipeline
from scripts.nev_ranking_pipeline import build_json, output_name, run

CSV = ROOT / "data" / "province_nev_penetration_2026_1_9_31province.csv"


class NevRankingPipelineTest(unittest.TestCase):
    def test_output_name_uses_compact_date(self):
        self.assertEqual(
            output_name("2026-12-20"), "province_nev_ranking_20261220.mp4"
        )

    def test_output_name_rejects_invalid_date(self):
        with self.assertRaises(ValueError):
            output_name("2026/12/20")

    def test_build_json_writes_render_input(self):
        with tempfile.TemporaryDirectory() as tmp:
            json_path = Path(tmp) / "nev_ranking.json"
            data = build_json(CSV, json_path, as_of=date(2026, 12, 20))
            self.assertEqual(data["count"], 31)
            self.assertEqual(data["asOf"], "2026-12-20")
            written = json.loads(json_path.read_text(encoding="utf-8"))
            self.assertEqual(written, data)

    def test_run_rejects_missing_audio_before_rendering(self):
        with mock.patch.object(pipeline, "BGM", Path("/nonexistent/sky_high.mp3")):
            with self.assertRaises(FileNotFoundError):
                run(render=True)

    def test_output_name_for_reveal_composition(self):
        self.assertEqual(
            output_name("2026-12-23", "NevReveal"),
            "province_nev_reveal_20261223.mp4",
        )

    def test_output_name_rejects_unknown_composition(self):
        with self.assertRaises(ValueError):
            output_name("2026-12-23", "Nope")

    def test_render_video_selects_the_composition(self):
        with mock.patch.object(pipeline.subprocess, "run") as run:
            pipeline.render_video(Path("/tmp/reveal.mp4"), "NevReveal")
        cmd = run.call_args.args[0]
        self.assertEqual(
            cmd[:6],
            [
                "npx",
                "remotion",
                "render",
                "src/index.ts",
                "NevReveal",
                "/tmp/reveal.mp4",
            ],
        )


if __name__ == "__main__":
    unittest.main()
