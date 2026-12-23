"""NevRanking: 31-province NEV penetration CSV -> nev_ranking.json -> rendered MP4."""

import argparse
import subprocess
from datetime import date
from pathlib import Path

from scripts.build_nev_ranking_data import (
    DEFAULT_AS_OF,
    DEFAULT_CSV,
    DEFAULT_OUT,
    build_json as _build_json,
)

ROOT = Path(__file__).resolve().parents[1]
DEFAULT_JSON = DEFAULT_OUT
BGM = ROOT / "public" / "sky_high.mp3"

COMPOSITIONS = {
    "NevRanking": "province_nev_ranking",
    "NevReveal": "province_nev_reveal",
}


def output_name(as_of: str, composition: str = "NevRanking") -> str:
    compact = as_of.replace("-", "")
    if len(compact) != 8 or not compact.isdigit():
        raise ValueError(f"Invalid date: {as_of!r}")
    if composition not in COMPOSITIONS:
        raise ValueError(f"Unknown composition: {composition!r}")
    return f"{COMPOSITIONS[composition]}_{compact}.mp4"


def build_json(
    csv_path: Path = DEFAULT_CSV,
    json_path: Path = DEFAULT_JSON,
    as_of: date = DEFAULT_AS_OF,
) -> dict:
    return _build_json(csv_path, json_path, as_of=as_of)


def render_video(out_path: Path, composition: str = "NevRanking") -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    subprocess.run(
        ["npx", "remotion", "render", "src/index.ts", composition, str(out_path)],
        cwd=ROOT,
        check=True,
    )


def run(
    csv_path: Path = DEFAULT_CSV,
    out_path: Path | None = None,
    render: bool = True,
    as_of: date = DEFAULT_AS_OF,
    composition: str = "NevRanking",
) -> Path:
    data = build_json(csv_path, as_of=as_of)
    if not render:
        return DEFAULT_JSON

    if not BGM.exists():
        raise FileNotFoundError(
            "Missing public/sky_high.mp3. Copy the existing NCS Sky High file "
            "into public/; the pipeline does not download it."
        )

    target = out_path or (ROOT / "out" / output_name(data["asOf"], composition))
    if not target.is_absolute():
        target = ROOT / target
    render_video(target, composition)
    return target


def main(argv: list[str] | None = None) -> None:
    parser = argparse.ArgumentParser(
        description="CSV -> nev_ranking.json -> rendered MP4"
    )
    parser.add_argument("--csv", type=Path, default=DEFAULT_CSV)
    parser.add_argument("--out", type=Path, default=None)
    parser.add_argument("--as-of", type=date.fromisoformat, default=DEFAULT_AS_OF)
    parser.add_argument(
        "--skip-render",
        action="store_true",
        help="only build src/data/nev_ranking.json",
    )
    parser.add_argument(
        "--composition",
        choices=sorted(COMPOSITIONS),
        default="NevRanking",
    )
    args = parser.parse_args(argv)
    print(
        run(
            args.csv,
            args.out,
            render=not args.skip_render,
            as_of=args.as_of,
            composition=args.composition,
        )
    )


if __name__ == "__main__":
    main()
