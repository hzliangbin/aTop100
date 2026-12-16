import argparse
import csv
import json
from datetime import date
from pathlib import Path

REQUIRED_COLUMNS = ("证券代码", "证券简称", "上市日期", "退市日期", "注册地省份")
FIRST_YEAR = 1990
LAST_YEAR = 2026
DEFAULT_AS_OF = date(2026, 12, 13)

PROVINCES = (
    "北京", "天津", "河北", "山西", "内蒙古", "辽宁", "吉林", "黑龙江",
    "上海", "江苏", "浙江", "安徽", "福建", "江西", "山东", "河南",
    "湖北", "湖南", "广东", "广西", "海南", "重庆", "四川", "贵州",
    "云南", "西藏", "陕西", "甘肃", "青海", "宁夏", "新疆",
)

PROVINCE_MAP = {
    "北京": "北京",
    "天津": "天津",
    "河北省": "河北",
    "山西省": "山西",
    "内蒙古自治区": "内蒙古",
    "辽宁省": "辽宁",
    "吉林省": "吉林",
    "黑龙江省": "黑龙江",
    "上海": "上海",
    "江苏省": "江苏",
    "浙江省": "浙江",
    "安徽省": "安徽",
    "福建省": "福建",
    "江西省": "江西",
    "山东省": "山东",
    "河南省": "河南",
    "湖北省": "湖北",
    "湖南省": "湖南",
    "广东省": "广东",
    "广西壮族自治区": "广西",
    "海南省": "海南",
    "重庆": "重庆",
    "四川省": "四川",
    "贵州省": "贵州",
    "云南省": "云南",
    "西藏自治区": "西藏",
    "陕西省": "陕西",
    "甘肃省": "甘肃",
    "青海省": "青海",
    "宁夏回族自治区": "宁夏",
    "新疆维吾尔自治区": "新疆",
}

MUNICIPALITIES = {
    "北京市": "北京",
    "上海市": "上海",
    "天津市": "天津",
    "重庆市": "重庆",
}


def normalize_province(raw: str) -> str:
    value = raw.strip()
    if value in PROVINCE_MAP:
        return PROVINCE_MAP[value]
    if value in PROVINCES:
        return value
    if value in MUNICIPALITIES:
        return MUNICIPALITIES[value]
    raise ValueError(f"Unknown province: {raw!r}")


def load_rows(csv_path: Path) -> list[dict]:
    rows = []
    seen = set()
    with Path(csv_path).open(encoding="utf-8-sig", newline="") as f:
        reader = csv.DictReader(f)
        fields = reader.fieldnames or ()
        missing = [column for column in REQUIRED_COLUMNS if column not in fields]
        if missing:
            raise ValueError(f"Missing required columns: {missing}")
        for row in reader:
            code = (row["证券代码"] or "").strip()
            if code in seen:
                raise ValueError(f"Duplicate stock code: {code!r}")
            seen.add(code)

            listed_text = (row["上市日期"] or "").strip()
            if not listed_text:
                raise ValueError(f"Missing listing date for {code!r}")
            try:
                listed = date.fromisoformat(listed_text)
            except ValueError as exc:
                raise ValueError(
                    f"Invalid listing date for {code!r}: {listed_text!r}"
                ) from exc

            delisted_text = (row["退市日期"] or "").strip()
            delisted = date.fromisoformat(delisted_text) if delisted_text else None

            rows.append(
                {
                    "code": code,
                    "name": row["证券简称"],
                    "listed": listed,
                    "delisted": delisted,
                    "province": normalize_province(row["注册地省份"]),
                }
            )
    return rows


def snapshot_counts(rows: list[dict], cutoff: date) -> dict[str, int]:
    counts = {province: 0 for province in PROVINCES}
    for row in rows:
        if row["listed"] > cutoff:
            continue
        if row["delisted"] is not None and row["delisted"] <= cutoff:
            continue
        counts[row["province"]] += 1
    return counts


def build(csv_path: Path, as_of: date = DEFAULT_AS_OF) -> dict:
    rows = load_rows(csv_path)
    years = []
    for year in range(FIRST_YEAR, LAST_YEAR + 1):
        cutoff = min(date(year, 12, 31), as_of)
        counts = snapshot_counts(rows, cutoff)
        years.append(
            {
                "year": year,
                "total": sum(counts.values()),
                "counts": counts,
            }
        )
    return {
        "asOf": as_of.isoformat(),
        "source": "Wind",
        "firstYear": FIRST_YEAR,
        "lastYear": LAST_YEAR,
        "provinces": list(PROVINCES),
        "years": years,
    }


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Wind all-A-share master table -> yearly province counts"
    )
    parser.add_argument("--csv", type=Path, required=True)
    parser.add_argument("--out", type=Path, required=True)
    parser.add_argument("--as-of", type=date.fromisoformat, default=DEFAULT_AS_OF)
    args = parser.parse_args()

    data = build(args.csv, as_of=args.as_of)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    args.out.write_text(
        json.dumps(data, ensure_ascii=False, indent=2) + "\n",
        encoding="utf-8",
    )
    print(args.out)


if __name__ == "__main__":
    main()
