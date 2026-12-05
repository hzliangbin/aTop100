import argparse
import csv
import json
from pathlib import Path

REQUIRED_COLUMNS = (
    "排名",
    "证券简称",
    "成交额(亿元)",
    "涨跌幅(%)",
    "交易日期",
    "数据来源",
)


def build(csv_path: Path) -> dict:
    with csv_path.open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        missing = [
            column for column in REQUIRED_COLUMNS if column not in (reader.fieldnames or [])
        ]
        if missing:
            raise ValueError(
                f"CSV is missing required columns: {', '.join(missing)}"
            )
        rows = list(reader)

    if len(rows) != 100:
        raise ValueError(f"Expected exactly 100 rows, got {len(rows)}")

    stocks = [
        {
            "rank": int(r["排名"]),
            "name": r["证券简称"],
            "amount": float(r["成交额(亿元)"]),
            "changePct": float(r["涨跌幅(%)"]),
        }
        for r in rows
    ]
    stocks.sort(key=lambda s: s["rank"])
    if [s["rank"] for s in stocks] != list(range(1, 101)):
        raise ValueError("Ranks must be exactly 1..100 with no duplicates or gaps")

    total = sum(s["amount"] for s in stocks)
    top10 = sum(s["amount"] for s in stocks if s["rank"] <= 10)

    pages = []
    for upper in range(100, 0, -10):
        lower = upper - 9
        pages.append(
            {
                "rangeLabel": f"{lower}–{upper}",
                "stocks": [s for s in stocks if lower <= s["rank"] <= upper],
            }
        )

    return {
        "date": rows[0]["交易日期"],
        "source": rows[0]["数据来源"],
        "count": len(stocks),
        "totalAmount": total,
        "top10Share": top10 / total * 100,
        "upCount": sum(1 for s in stocks if s["changePct"] > 0),
        "downCount": sum(1 for s in stocks if s["changePct"] < 0),
        "flatCount": sum(1 for s in stocks if s["changePct"] == 0),
        "pages": pages,
    }


def main() -> None:
    parser = argparse.ArgumentParser(description="Build paginated TOP100 JSON from CSV")
    parser.add_argument("--csv", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    args = parser.parse_args()

    data = build(args.csv)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
