import argparse
import json
import subprocess
from datetime import date
from pathlib import Path

from scripts.build_province_data import DEFAULT_AS_OF, build

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_CSV = ROOT / "data" / "wind_all_a_shares_20261213.csv"
DEFAULT_JSON = ROOT / "src" / "data" / "province_race.json"
BGM = ROOT / "public" / "sky_high.mp3"


def output_name(as_of: str) -> str:
    compact = as_of.replace("-", "")
    if len(compact) != 8 or not compact.isdigit():
        raise ValueError(f"Invalid date: {as_of!r}")
    return f"province_race_{compact}.mp4"


def build_json(
    csv_path: Path,
    json_path: Path = DEFAULT_JSON,
    as_of: date = DEFAULT_AS_OF,
) -> dict:
    data = build(csv_path, as_of=as_of)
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
            "ProvinceRace",
            str(out_path),
        ],
        cwd=ROOT,
        check=True,
    )


def run(
    csv_path: Path = DEFAULT_CSV,
    out_path: Path | None = None,
    render: bool = True,
    as_of: date = DEFAULT_AS_OF,
) -> Path:
    data = build_json(csv_path, as_of=as_of)
    if not render:
        return DEFAULT_JSON

    if not BGM.exists():
        raise FileNotFoundError(
            "Missing public/sky_high.mp3. Copy the existing NCS Sky High file "
            "into public/; the pipeline does not download it."
        )

    target = out_path or (ROOT / "out" / output_name(data["asOf"]))
    if not target.is_absolute():
        target = ROOT / target
    render_video(target)
    return target


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Wind all-A-share CSV -> province_race.json -> rendered MP4"
    )
    parser.add_argument("--csv", type=Path, default=DEFAULT_CSV)
    parser.add_argument("--out", type=Path, default=None)
    parser.add_argument("--as-of", type=date.fromisoformat, default=DEFAULT_AS_OF)
    parser.add_argument(
        "--skip-render",
        action="store_true",
        help="only build src/data/province_race.json",
    )
    args = parser.parse_args()
    print(
        run(args.csv, args.out, render=not args.skip_render, as_of=args.as_of)
    )


if __name__ == "__main__":
    main()
