import argparse
import wave
from pathlib import Path

import numpy as np

CHORDS = [
    (110.00, 164.81, 220.00, 261.63, 329.63),
    (87.31, 130.81, 174.61, 220.00, 261.63),
    (130.81, 196.00, 261.63, 329.63, 392.00),
    (98.00, 146.83, 196.00, 246.94, 293.66),
]


def _raised_cosine_fade(
    n: int, sample_rate: int, fade_seconds: float, fade_in: bool
) -> np.ndarray:
    fade_samples = min(n, int(round(fade_seconds * sample_rate)))
    env = np.ones(n, dtype=np.float64)
    if fade_samples > 0:
        curve = 0.5 - 0.5 * np.cos(np.linspace(0, np.pi, fade_samples))
        if fade_in:
            env[:fade_samples] = curve
        else:
            env[-fade_samples:] = curve[::-1]
    return env


def make_bgm(
    out_path: Path,
    duration_seconds: float = 60.0,
    sample_rate: int = 44100,
) -> None:
    total = int(round(duration_seconds * sample_rate))
    mix = np.zeros((total, 2), dtype=np.float64)

    segment = duration_seconds / len(CHORDS)
    overlap = min(1.0, segment * 0.25)
    fade = min(2.0, segment * 0.5)

    for index, chord in enumerate(CHORDS):
        start = max(0.0, index * segment - overlap / 2)
        end = min(duration_seconds, (index + 1) * segment + overlap / 2)
        s0 = int(round(start * sample_rate))
        s1 = int(round(end * sample_rate))
        n = s1 - s0
        t = np.arange(n, dtype=np.float64) / sample_rate

        left = np.zeros(n, dtype=np.float64)
        right = np.zeros(n, dtype=np.float64)
        amplitude = 0.18 / len(chord)
        for frequency in chord:
            left += amplitude * np.sin(2 * np.pi * frequency * t)
            right += amplitude * np.sin(2 * np.pi * frequency * 1.001 * t)

        tremolo = 1.0 + 0.03 * np.sin(2 * np.pi * 0.1 * t)
        envelope = _raised_cosine_fade(n, sample_rate, fade, True) * (
            _raised_cosine_fade(n, sample_rate, fade, False)
        )
        mix[s0:s1, 0] += left * tremolo * envelope
        mix[s0:s1, 1] += right * tremolo * envelope

    global_fade = _raised_cosine_fade(
        total, sample_rate, min(2.0, duration_seconds * 0.1), True
    ) * _raised_cosine_fade(
        total, sample_rate, min(3.0, duration_seconds * 0.15), False
    )
    mix *= global_fade[:, None]

    peak = np.abs(mix).max()
    if peak > 0:
        mix = mix / peak * 0.22

    pcm = np.clip(mix * 32767, -32768, 32767).astype(np.int16)
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with wave.open(str(out_path), "wb") as w:
        w.setnchannels(2)
        w.setsampwidth(2)
        w.setframerate(sample_rate)
        w.writeframes(pcm.tobytes())


def main() -> None:
    parser = argparse.ArgumentParser(description="Synthesize a soft ambient BGM bed")
    parser.add_argument("out", type=Path)
    parser.add_argument("--duration", type=float, default=60.0)
    parser.add_argument("--sample-rate", type=int, default=44100)
    args = parser.parse_args()
    make_bgm(args.out, args.duration, args.sample_rate)


if __name__ == "__main__":
    main()
