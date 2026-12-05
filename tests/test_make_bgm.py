import sys
import tempfile
import unittest
import wave
from pathlib import Path

import numpy as np

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.make_bgm import make_bgm


class MakeBgmTest(unittest.TestCase):
    def test_duration_channels_and_peak(self):
        with tempfile.TemporaryDirectory() as tmp:
            out = Path(tmp) / "bgm.wav"
            make_bgm(out, duration_seconds=2.0, sample_rate=22050)
            with wave.open(str(out)) as w:
                self.assertEqual(w.getnchannels(), 2)
                self.assertEqual(w.getframerate(), 22050)
                self.assertAlmostEqual(w.getnframes() / 22050, 2.0, places=2)
                raw = w.readframes(w.getnframes())
            samples = np.frombuffer(raw, dtype=np.int16)
            self.assertLessEqual(int(np.abs(samples).max()), int(0.3 * 32767))
            self.assertGreater(int(np.abs(samples).max()), 0)


if __name__ == "__main__":
    unittest.main()
