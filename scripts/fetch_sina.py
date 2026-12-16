"""从新浪财经取「沪深 A 股成交额前 N 名」，写成与 Wind 导出同构的 CSV。

用途
----
1. 校验 Wind 数据：在 ZCode 里用 Wind 插件（wind-stock 的 search_stocks 工具）取到
   榜单后，用本脚本从新浪独立取同一交易日的数据，逐条对比。
2. 替代 Wind：在没有 ZCode、或 Wind 插件不可用的环境里，直接用本脚本取数出片。

用法
----
在项目根目录执行。只用标准库，需要能访问新浪的行情域名：

    python3 -m scripts.fetch_sina                      # 最新交易日，前 100 名
    python3 -m scripts.fetch_sina --date 2026-12-04    # 最新交易日不是该日期就退出
    python3 -m scripts.fetch_sina --verify             # 每只再用日 K 线复核收盘价、成交量
    python3 -m scripts.fetch_sina --top 150 --out /tmp/x.csv

默认写到 data/sina_a_top<名次数>_amount_<YYYYMMDD>.csv。列与 Wind 导出的 CSV 完全一致，
只是 `数据来源` 一列为「新浪」，所以可以直接交给现有管线：

    python3 -m scripts.pipeline --csv data/sina_a_top100_amount_20261204.csv

管线要求恰好 100 行，出片时不要改 --top。

耗时：默认 3 个请求；--verify 每只股票多 1 个请求，100 只约 1 到 2 分钟。

和 Wind 数据对比时
------------------
同一交易日下，`排名`、`Wind代码`、`成交额(亿元)`、`收盘价(元)`、`成交量(股)` 应与 Wind
完全一致。以下是已知差异，不算数据错误：

- `涨跌幅(%)`：新浪只有 3 位小数，第 4 位是 0。
- `换手率(%)`：口径不同。绝大多数股票相差不到 0.01 个百分点，个别股票因为两边的
  股本口径不同会差得更多（2026-12-09 的光洋股份：Wind 14.29，新浪 15.07），不算数据错误。
- `证券简称`：Wind 带「-U」「-W」后缀的股票，新浪不带，例如新浪是「宇树科技」，
  Wind 是「宇树科技-W」。新浪名称里用于对齐的空格（如「五 粮 液」）脚本已去除。

限制
----
- 只有最新交易日的快照，取不了历史日期，所以校验不了 Wind 的历史数据。
- 盘中运行取到的是实时快照，脚本只在 stderr 给出警告，不会中止。
- 这是新浪网页内部使用的接口，不是正式开放的 API，字段和条数上限可能变化。
- 退出方式：日期不符或 --verify 不通过，打印原因后以状态码 1 退出；参数错误为 2；
  网络重试耗尽、条数不足、代码重复、排序不对会抛异常。
"""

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
        # Sina pads some names with spaces (五 粮 液) and uses full-width letters (京东方Ａ)
        "".join(unicodedata.normalize("NFKC", item["name"]).split()),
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
        description="Fetch the A-share turnover ranking from Sina Finance",
        epilog=(
            "examples:\n"
            "  python3 -m scripts.fetch_sina\n"
            "  python3 -m scripts.fetch_sina --date 2026-12-04\n"
            "  python3 -m scripts.fetch_sina --verify\n"
            "  python3 -m scripts.fetch_sina --top 150 --out /tmp/x.csv\n"
            "\n"
            "The module docstring explains how to compare the output against "
            "Wind data."
        ),
        formatter_class=argparse.RawDescriptionHelpFormatter,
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
    name = f"sina_a_top{args.top}_amount_{date.replace('-', '')}.csv"
    out_path = args.out or ROOT / "data" / name
    write_csv(rows, out_path)

    total = sum(float(item["amount"]) for item in items) / 1e8
    lowest = float(items[-1]["amount"]) / 1e8
    print(f"{out_path}  {date}  {len(rows)} rows  total {total:.2f} 亿元  lowest {lowest:.4f} 亿元")


if __name__ == "__main__":
    main()
