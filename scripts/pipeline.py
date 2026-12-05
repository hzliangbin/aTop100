import argparse
import json
import subprocess
from pathlib import Path

from scripts.build_data import build

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CSV = ROOT / "data" / "wind_a_top100_amount_20261204.csv"
DEFAULT_JSON = ROOT / "src" / "data" / "top100.json"
BGM = ROOT / "public" / "sky_high.mp3"


def output_name(date: str) -> str:
    compact = date.replace("-", "")
    if len(compact) != 8 or not compact.isdigit():
        raise ValueError(f"Invalid date in CSV: {date!r}")
    return f"a_share_top100_{compact}.mp4"


def build_json(csv_path: Path, json_path: Path = DEFAULT_JSON) -> dict:
    data = build(csv_path)
    json_path.parent.mkdir(parents=True, exist_ok=True)
    json_path.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    return data


def render_video(out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        [
            "npx",
            "remotion",
            "render",
            "src/index.ts",
            "Top100",
            str(out_path),
        ],
        cwd=ROOT,
        check=True,
    )


def run(
    csv_path: Path = DEFAULT_CSV,
    out_path: Path | None = None,
    render: bool = True,
) -> Path:
    data = build_json(csv_path)
    if not render:
        return DEFAULT_JSON

    if not BGM.exists():
        raise FileNotFoundError(
            "Missing public/sky_high.mp3. Copy the existing NCS Sky High file "
            "into public/; the pipeline does not download it."
        )

    target = out_path or (ROOT / "out" / output_name(data["date"]))
    if not target.is_absolute():
        target = ROOT / target
    render_video(target)
    return target


def main() -> None:
    parser = argparse.ArgumentParser(
        description="CSV -> top100.json -> rendered MP4"
    )
    parser.add_argument("--csv", type=Path, default=DEFAULT_CSV)
    parser.add_argument("--out", type=Path, default=None)
    parser.add_argument(
        "--skip-render",
        action="store_true",
        help="only build src/data/top100.json",
    )
    args = parser.parse_args()
    print(run(args.csv, args.out, render=not args.skip_render))


if __name__ == "__main__":
    main()
