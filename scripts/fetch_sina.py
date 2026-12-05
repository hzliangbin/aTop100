import argparse
import csv
import json
import re
import sys
import time
import unicodedata
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
QUOTE_URL = "https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeData"
COUNT_URL = "https://vip.stock.finance.sina.com.cn/quotes_service/api/json_v2.php/Market_Center.getHQNodeStockCount"
KLINE_URL = "https://quotes.sina.cn/cn/api/json_v2.php/CN_MarketDataService.getKLineData"
PAGE_SIZE = 100  # the endpoint caps `num` at 100 rows no matter what is sent
HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/126.0 Safari/537.36"
    ),
    "Referer": "https://finance.sina.com.cn/",
}
COLUMNS = (
    "排名",
    "Wind代码",  # same header as the Wind export so scripts/build_data.py can read it
    "证券简称",
    "成交额(亿元)",
    "成交量(股)",
    "换手率(%)",
    "涨跌幅(%)",
    "收盘价(元)",
    "交易日期",
    "数据来源",
)
SOURCE = "新浪"


def get_text(url: str, retries: int = 3) -> str:
    request = urllib.request.Request(url, headers=HEADERS)
    last_error = "empty response"
    for attempt in range(1, retries + 1):
        try:
            with urllib.request.urlopen(request, timeout=15) as response:
                text = response.read().decode("utf-8").strip()
            if text:
                return text
        except OSError as error:
            last_error = error
        if attempt < retries:
            time.sleep(5 * attempt)
    raise RuntimeError(
        f"request failed after {retries} attempts: {url} ({last_error})"
    )


def parse_json(text: str):
    # Sina may wrap the payload like a JSONP callback: `/*...*/([...])`.
    match = re.search(r"\((\[.*\])\)\s*;?$", text, re.S)
    return json.loads(match.group(1) if match else text)


def to_wind_code(symbol: str) -> str:
    return f"{symbol[2:]}.{symbol[:2].upper()}"


def fetch_universe(node: str) -> int:
    query = urllib.parse.urlencode({"node": node})
    return int(get_text(f"{COUNT_URL}?{query}").strip('"'))


def fetch_page(node: str, page: int) -> list[dict]:
    query = urllib.parse.urlencode(
        {"page": page, "num": PAGE_SIZE, "sort": "amount", "asc": 0, "node": node}
    )
    return parse_json(get_text(f"{QUOTE_URL}?{query}")) or []


def fetch_ranking(node: str, top: int) -> list[dict]:
    items: list[dict] = []
    page = 1
    # `num` must stay the same on every page: the offset is (page - 1) * num.
    while len(items) < top:
        batch = fetch_page(node, page)
        if not batch:
            break
        items.extend(batch)
        page += 1
        if len(items) < top:
            time.sleep(0.6)
    return items[:top]


def fetch_trading_date(symbol: str = "sh000001") -> str:
    query = urllib.parse.urlencode(
        {"symbol": symbol, "scale": 240, "ma": "no", "datalen": 1}
    )
    return parse_json(get_text(f"{KLINE_URL}?{query}"))[-1]["day"]


def validate(items: list[dict], top: int, universe: int) -> None:
    if top > universe:
        raise ValueError(f"--top {top} exceeds the {universe} stocks in this node")
    if len(items) != top:
        raise ValueError(f"Expected {top} rows, got {len(items)}")
    symbols = [item["symbol"] for item in items]
    if len(set(symbols)) != len(symbols):
        raise ValueError("Duplicate symbols in ranking")
    amounts = [float(item["amount"]) for item in items]
    if any(later > earlier for earlier, later in zip(amounts, amounts[1:])):
        raise ValueError("Rows are not sorted by turnover")


def verify_bars(items: list[dict], date: str) -> list[str]:
    # One request per stock: the latest daily bar must match the ranking row.
    problems = []
    for item in items:
        query = urllib.parse.urlencode(
            {"symbol": item["symbol"], "scale": 240, "ma": "no", "datalen": 1}
        )
        bar = parse_json(get_text(f"{KLINE_URL}?{query}"))[-1]
        same_day = bar["day"] == date
        same_close = abs(float(bar["close"]) - float(item["trade"])) < 1e-6
        same_volume = int(bar["volume"]) == int(item["volume"])
        if not (same_day and same_close and same_volume):
            problems.append(f'{item["name"]}: daily bar differs from ranking row')
        time.sleep(0.6)
    return problems


def to_row(rank: int, item: dict, date: str) -> list:
    return [
        rank,
        to_wind_code(item["symbol"]),
        # full-width letters in Sina names (京东方Ａ) become half-width, as in Wind
        unicodedata.normalize("NFKC", item["name"]),
        f'{float(item["amount"]) / 1e8:.4f}',
        int(item["volume"]),
        f'{float(item["turnoverratio"]):.4f}',
        f'{float(item["changepercent"]):.4f}',
        f'{float(item["trade"]):g}',
        date,
        SOURCE,
    ]


def write_csv(rows: list[list], out_path: Path) -> None:
    out_path.parent.mkdir(parents=True, exist_ok=True)
    with out_path.open("w", encoding="utf-8-sig", newline="") as f:
        writer = csv.writer(f)
        writer.writerow(COLUMNS)
        writer.writerows(rows)


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Fetch the A-share turnover ranking from Sina Finance"
    )
    parser.add_argument("--top", type=int, default=100)
    parser.add_argument(
        "--node", default="hs_a", help="Sina market node (default: hs_a, 沪深A股)"
    )
    parser.add_argument(
        "--date", default=None, help="fail unless this is the latest trading date"
    )
    parser.add_argument(
        "--verify",
        action="store_true",
        help="re-check close and volume against Sina daily bars (one request per stock)",
    )
    parser.add_argument("--out", type=Path, default=None)
    args = parser.parse_args()

    if args.top < 1:
        parser.error("--top must be positive")

    date = fetch_trading_date()
    if args.date and args.date != date:
        sys.exit(f"Latest trading date is {date}, not {args.date}")

    items = fetch_ranking(args.node, args.top)
    validate(items, args.top, fetch_universe(args.node))

    intraday = [item for item in items if item.get("ticktime", "") < "15:00:00"]
    if intraday:
        print(
            f"Warning: {len(intraday)} rows are timestamped before 15:00:00, "
            "so this is an intraday snapshot",
            file=sys.stderr,
        )

    if args.verify:
        problems = verify_bars(items, date)
        if problems:
            sys.exit("Daily bar check failed:\n" + "\n".join(problems))

    rows = [to_row(rank, item, date) for rank, item in enumerate(items, 1)]
    out_path = args.out or ROOT / "data" / f"sina_a_top100_amount_{date.replace('-', '')}.csv"
    write_csv(rows, out_path)

    total = sum(float(item["amount"]) for item in items) / 1e8
    lowest = float(items[-1]["amount"]) / 1e8
    print(f"{out_path}  {date}  {len(rows)} rows  total {total:.2f} 亿元  lowest {lowest:.4f} 亿元")


if __name__ == "__main__":
    main()
