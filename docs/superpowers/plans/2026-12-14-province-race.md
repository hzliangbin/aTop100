# A股上市公司数量 · 省份排位赛 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用 1990–2026 年末快照生成一条 60 秒竖屏 racing bar + 31 省方格地图视频。

**Architecture:** 新增 Python 脚本把 Wind 全 A 股主表转成逐年省份计数 JSON；新增独立的 Remotion `ProvinceRace` 组合渲染（片头 4s + 排位 54s + 2026 停留署名 2s）；现有 `Top100` 组合、组件与流水线不改动。

**Tech Stack:** Python 3.11（仅标准库）、Remotion 4.0.548、React 19、TypeScript、Vitest、unittest。

**Spec:** `docs/superpowers/specs/2026-12-14-province-race-design.md`

## Global Constraints

- 视频规格：1080×1920，30fps，1800 帧（60s），H.264 MP4。
- 数据口径：沪深京 A 股（Wind 导出已含），按“注册地省份”归省；1990–2026 年末快照；退市公司在退市前计入；2026 年截止 `2026-12-13`。
- 31 个省级行政区，不含港澳台；省份名称必须归一化为短名，未知值必须抛错。
- **所有可见数字（柱条数量、全国合计、地图数字/颜色、TOP12 排序）一律取目标年份精确快照，不做数值插值**；只有柱条几何做过渡，且在区间前 60% 内完成。
- 最后 60 帧：2026 排名表与地图保持可见，只在底部淡入署名条；年份标签必须是 2026。
- 复用 `src/theme.ts` 的 `theme`、`SAFE`、`FONT`、`MONO_FONT` 与 `public/sky_high.mp3`；安全区上 168 / 下 240 / 左 96 / 右 208。
- 不修改 `Top100Video.tsx`、`RankPage.tsx`、`TitleCard.tsx`、`Outro.tsx` 的现有行为。
- Python 只用标准库；不要引入 pandas。
- 提交策略：本会话默认不 commit；任务末尾的提交步骤仅在用户明确要求时执行，否则以“运行测试通过”为检查点。若执行时在 `main` 分支，先建功能分支。

## Review Focus

- CSV 中出现未知/拼写错误的省份（如“火星省”）时，构建必须报错退出，不能静默丢弃该公司。
- 年末边界：12-31 上市计入当年；12-31 退市不计入当年；次年 1-1 退市计入上年。
- 过渡帧：任何一帧显示的数量、地图颜色、TOP12 顺序都必须来自目标年份快照，不能出现非整数或与数字不符的条长。
- 早年小样本：某年 `max == min` 或存在 0 值时，色阶不能除零；0 必须与 1–9 有可区分底色。
- 方格地图：31 省必须恰好各出现一次；重复/缺失坐标会让省份在地图上静默消失。

---

### Task 1: Wind 全 A 股主表 → 逐年省份计数 JSON

**Files:**
- Create: `scripts/build_province_data.py`
- Test: `tests/test_build_province_data.py`

**Interfaces:**
- Consumes: `data/wind_all_a_shares_20261213.csv`（列：证券代码、证券简称、上市日期、退市日期、注册地省份）。
- Produces:
  - `FIRST_YEAR = 1990`、`LAST_YEAR = 2026`、`DEFAULT_AS_OF = date(2026, 12, 13)`
  - `PROVINCES: tuple[str, ...]`（31 个短名，按行政区划顺序）
  - `PROVINCE_MAP: dict[str, str]`（原始值 → 短名）
  - `normalize_province(raw: str) -> str`
  - `snapshot_counts(rows: list[dict], cutoff: date) -> dict[str, int]`
  - `build(csv_path: Path, as_of: date = DEFAULT_AS_OF) -> dict`
  - JSON 结构：
    ```json
    {
      "asOf": "2026-12-13",
      "source": "Wind",
      "firstYear": 1990,
      "lastYear": 2026,
      "provinces": ["北京", "..."],
      "years": [
        {"year": 1990, "total": 9, "counts": {"北京": 0, "上海": 4, "...": 0}}
      ]
    }
    ```

- [ ] **Step 1: Write the failing tests**

Create `tests/test_build_province_data.py`:

```python
import csv as csv_module
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.build_province_data import (
    PROVINCES,
    PROVINCE_MAP,
    build,
    normalize_province,
    snapshot_counts,
)

CSV = ROOT / "data" / "wind_all_a_shares_20261213.csv"


class RealDataTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build(CSV, as_of=date(2026, 12, 13))

    def test_years_are_contiguous(self):
        years = [y["year"] for y in self.data["years"]]
        self.assertEqual(years, list(range(1990, 2027)))

    def test_totals_match_known_history(self):
        totals = {y["year"]: y["total"] for y in self.data["years"]}
        self.assertEqual(totals[1990], 9)
        self.assertEqual(totals[2000], 1060)
        self.assertEqual(totals[2010], 2041)
        self.assertEqual(totals[2026], 5583)

    def test_2013_ipo_pause_is_preserved(self):
        totals = {y["year"]: y["total"] for y in self.data["years"]}
        self.assertLess(totals[2013], totals[2012])

    def test_every_year_has_all_31_provinces_and_sums(self):
        self.assertEqual(len(PROVINCES), 31)
        for year in self.data["years"]:
            self.assertEqual(sorted(year["counts"]), sorted(PROVINCES))
            self.assertEqual(sum(year["counts"].values()), year["total"])

    def test_1990_counts(self):
        year = self.data["years"][0]
        self.assertEqual(year["counts"]["上海"], 4)
        self.assertEqual(year["counts"]["广东"], 2)
        self.assertEqual(year["counts"]["北京"], 0)

    def test_2026_top_five(self):
        counts = self.data["years"][-1]["counts"]
        top = sorted(PROVINCES, key=lambda p: (-counts[p], PROVINCES.index(p)))[:5]
        self.assertEqual(
            [(p, counts[p]) for p in top],
            [("广东", 910), ("浙江", 756), ("江苏", 743), ("北京", 483), ("上海", 449)],
        )

    def test_all_raw_provinces_map(self):
        with CSV.open(encoding="utf-8-sig", newline="") as f:
            raw = {row["注册地省份"] for row in csv_module.DictReader(f)}
        self.assertTrue(raw)
        for value in raw:
            self.assertIn(normalize_province(value), PROVINCES)
        self.assertEqual(len(PROVINCE_MAP), len(set(PROVINCE_MAP.values())) + 0)


class BoundaryTest(unittest.TestCase):
    FIELDNAMES = ["证券代码", "证券简称", "上市日期", "退市日期", "注册地省份"]

    def _build(self, rows):
        with tempfile.TemporaryDirectory() as tmp:
            path = Path(tmp) / "input.csv"
            with path.open("w", encoding="utf-8-sig", newline="") as f:
                writer = csv_module.DictWriter(f, fieldnames=self.FIELDNAMES)
                writer.writeheader()
                writer.writerows(rows)
            return build(path, as_of=date(2026, 12, 13))

    def test_year_end_boundaries(self):
        rows = [
            {"证券代码": "000001.SZ", "证券简称": "A", "上市日期": "2000-12-31", "退市日期": "", "注册地省份": "广东省"},
            {"证券代码": "000002.SZ", "证券简称": "B", "上市日期": "2001-01-01", "退市日期": "", "注册地省份": "广东省"},
            {"证券代码": "000003.SZ", "证券简称": "C", "上市日期": "1995-01-01", "退市日期": "2001-01-01", "注册地省份": "广东省"},
            {"证券代码": "000004.SZ", "证券简称": "D", "上市日期": "1995-01-01", "退市日期": "2000-12-31", "注册地省份": "广东省"},
        ]
        data = self._build(rows)
        counts = {y["year"]: y["counts"]["广东"] for y in data["years"]}
        self.assertEqual(counts[2000], 2)  # A + C
        self.assertEqual(counts[2001], 2)  # A + B

    def test_unknown_province_raises(self):
        rows = [
            {"证券代码": "000001.SZ", "证券简称": "A", "上市日期": "2000-01-01", "退市日期": "", "注册地省份": "火星省"},
        ]
        with self.assertRaises(ValueError):
            self._build(rows)


class SnapshotTest(unittest.TestCase):
    def test_snapshot_keeps_all_provinces_including_zero(self):
        rows = [
            {"code": "1", "name": "A", "listed": date(2000, 1, 1), "delisted": None, "province": "北京"},
        ]
        counts = snapshot_counts(rows, date(2000, 12, 31))
        self.assertEqual(counts["北京"], 1)
        self.assertEqual(counts["青海"], 0)
        self.assertEqual(len(counts), 31)


if __name__ == "__main__":
    unittest.main()
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `python3 -m unittest tests.test_build_province_data -v`
Expected: FAIL with `ModuleNotFoundError: No module named 'scripts.build_province_data'`.

- [ ] **Step 3: Implement `scripts/build_province_data.py`**

Required details:

```python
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
```

`PROVINCE_MAP` 至少覆盖导出文件里的 31 个原始值（`广东省`、`北京`、`上海`、`天津`、`重庆`、
`新疆维吾尔自治区`、`广西壮族自治区`、`内蒙古自治区`、`西藏自治区`、`宁夏回族自治区` 等）；
另外接受 `北京市/上海市/天津市/重庆市` 与无后缀短名，方便后续导出复用。未知值抛
`ValueError(f"Unknown province: {raw!r}")`。

- `load_rows(csv_path)`: 用 `utf-8-sig` 读取；校验必需列；每行生成
  `{"code", "name", "listed": date, "delisted": date|None, "province": str}`；
  上市日期为空或解析失败抛 `ValueError`；重复证券代码抛 `ValueError`。
- `snapshot_counts(rows, cutoff)`: 返回 31 省的完整字典（默认 0），只统计
  `listed <= cutoff` 且（`delisted is None or delisted > cutoff`）。
- `build(csv_path, as_of=DEFAULT_AS_OF)`: 对 `year in range(1990, 2027)`，
  `cutoff = min(date(year, 12, 31), as_of)`；输出上述 JSON 结构。
- `main()`: `--csv`（必填）、`--out`（必填）、`--as-of`（默认 `2026-12-13`）；
  写入前 `mkdir(parents=True, exist_ok=True)`。

- [ ] **Step 4: Run tests to verify they pass**

Run: `python3 -m unittest tests.test_build_province_data -v`
Expected: all tests PASS.

- [ ] **Step 5: Generate the JSON and spot-check**

Run:
```bash
python3 -m scripts.build_province_data \
  --csv data/wind_all_a_shares_20261213.csv \
  --out src/data/province_race.json \
  --as-of 2026-12-13
python3 -c "import json;d=json.load(open('src/data/province_race.json'));print(d['years'][0]['total'], d['years'][-1]['total'], len(d['years']))"
```
Expected: `9 5583 37`.

- [ ] **Step 6: Checkpoint**

Run: `python3 -m unittest tests.test_build_province_data -v`
Expected: PASS. Commit only if the user asked.

---

### Task 2: 渲染流水线、Makefile 与生成物忽略

**Files:**
- Create: `scripts/province_pipeline.py`
- Test: `tests/test_province_pipeline.py`
- Modify: `Makefile`
- Modify: `.gitignore`

**Interfaces:**
- Consumes: `scripts.build_province_data.build`、`data/wind_all_a_shares_20261213.csv`。
- Produces:
  - `output_name(as_of: str) -> str`（`"2026-12-13"` → `"province_race_20261213.mp4"`）
  - `build_json(csv_path: Path, json_path: Path = DEFAULT_JSON, as_of: date = DEFAULT_AS_OF) -> dict`
  - `run(csv_path=DEFAULT_CSV, out_path=None, render=True, as_of=DEFAULT_AS_OF) -> Path`
  - Make 目标：`province-data`、`province-render`、`province-video`

- [ ] **Step 1: Write the failing tests**

Create `tests/test_province_pipeline.py`:

```python
import json
import sys
import tempfile
import unittest
from datetime import date
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.province_pipeline import build_json, output_name

CSV = ROOT / "data" / "wind_all_a_shares_20261213.csv"


class ProvincePipelineTest(unittest.TestCase):
    def test_output_name_uses_compact_date(self):
        self.assertEqual(output_name("2026-12-13"), "province_race_20261213.mp4")

    def test_output_name_rejects_invalid_date(self):
        with self.assertRaises(ValueError):
            output_name("2026/12/13")

    def test_build_json_writes_render_input(self):
        with tempfile.TemporaryDirectory() as tmp:
            json_path = Path(tmp) / "province_race.json"
            data = build_json(CSV, json_path, as_of=date(2026, 12, 13))
            self.assertEqual(len(data["years"]), 37)
            self.assertEqual(data["years"][-1]["total"], 5583)
            written = json.loads(json_path.read_text(encoding="utf-8"))
            self.assertEqual(written["asOf"], "2026-12-13")
            self.assertEqual(written["provinces"][0], "北京")


if __name__ == "__main__":
    unittest.main()
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `python3 -m unittest tests.test_province_pipeline -v`
Expected: FAIL with `ModuleNotFoundError`.

- [ ] **Step 3: Implement `scripts/province_pipeline.py`**

Mirror `scripts/pipeline.py`:

- `ROOT`、`DEFAULT_CSV = ROOT / "data" / "wind_all_a_shares_20261213.csv"`、
  `DEFAULT_JSON = ROOT / "src" / "data" / "province_race.json"`、
  `BGM = ROOT / "public" / "sky_high.mp3"`。
- `output_name(as_of)`: 去掉 `-` 后必须是 8 位数字，否则 `ValueError`。
- `build_json(...)`: 调用 `build()`，写 JSON（`ensure_ascii=False, indent=2`）。
- `run(...)`: 构建 JSON；`render=False` 时返回 JSON 路径；否则检查 BGM 存在，
  目标默认 `ROOT / "out" / output_name(data["asOf"])`，执行
  `npx remotion render src/index.ts ProvinceRace <out>`（`cwd=ROOT, check=True`）。
- `main()`: `--csv`、`--out`、`--as-of`、`--skip-render`。

- [ ] **Step 4: Run tests to verify they pass**

Run: `python3 -m unittest tests.test_province_pipeline -v`
Expected: PASS.

- [ ] **Step 5: Add Makefile targets and .gitignore entry**

`Makefile` 增加变量与目标（保留现有内容不变）：

```make
PROVINCE_CSV ?= data/wind_all_a_shares_20261213.csv
AS_OF ?= 2026-12-13

province-data:
	$(PYTHON) -m scripts.build_province_data --csv $(PROVINCE_CSV) --out src/data/province_race.json --as-of $(AS_OF)

province-render:
	$(PYTHON) -m scripts.province_pipeline --csv $(PROVINCE_CSV) --as-of $(AS_OF)

province-video: province-render
```

并把 `province-data province-render province-video` 加入 `.PHONY`。
把现有 `test: data` 改为 `test: data province-data`，保证 `tsc --noEmit` 时
`src/data/province_race.json` 一定存在（该文件被 Git 忽略）。
`.gitignore` 在 `src/data/top100.json` 下一行加入 `src/data/province_race.json`。

- [ ] **Step 6: Verify Makefile wiring**

Run: `make province-data`
Expected: 生成 `src/data/province_race.json`，无报错。
Run: `git status --short` 确认 JSON 被忽略（不出现 `src/data/province_race.json`）。

- [ ] **Step 7: Checkpoint**

Run: `python3 -m unittest discover tests -v`
Expected: 全部 PASS（含现有测试）。Commit only if the user asked.

---

### Task 3: 时间轴、排名与柱条数学（纯函数）

**Files:**
- Create: `src/province/types.ts`
- Create: `src/province/timeline.ts`
- Create: `src/province/raceMath.ts`
- Test: `tests/province.test.ts`

**Interfaces:**
- Consumes: `src/data/province_race.json` 的结构。
- Produces:
  - `ProvinceYear { year: number; total: number; counts: Record<string, number> }`
  - `ProvinceRaceData { asOf: string; source: string; firstYear: number; lastYear: number; provinces: string[]; years: ProvinceYear[] }`
  - `INTRO_FRAMES = 120`、`RACE_FRAMES = 1620`、`OUTRO_FRAMES = 60`、`TOTAL_FRAMES = 1800`、`FRAMES_PER_YEAR = 45`、`FIRST_YEAR = 1990`、`LAST_YEAR = 2026`、`TOP_N = 12`
  - `yearAt(raceFrame: number): number`
  - `RankedProvince { province: string; count: number }`
  - `rankProvinces(counts: Record<string, number>, provinces: string[], n = TOP_N): RankedProvince[]`
  - `barWidthPct(count: number, max: number): number`
  - `tweenBarWidth(prev: number, curr: number, max: number, progress: number): number`

- [ ] **Step 1: Write the failing tests**

Create `tests/province.test.ts`:

```ts
import { describe, expect, it } from "vitest";
import {
  FRAMES_PER_YEAR,
  INTRO_FRAMES,
  LAST_YEAR,
  RACE_FRAMES,
  TOTAL_FRAMES,
  yearAt,
  rankProvinces,
} from "../src/province/timeline";
import { barWidthPct, tweenBarWidth } from "../src/province/raceMath";

describe("timeline", () => {
  it("keeps 1800 frames", () => {
    expect(INTRO_FRAMES).toBe(120);
    expect(RACE_FRAMES).toBe(1620);
    expect(FRAMES_PER_YEAR).toBe(45);
    expect(TOTAL_FRAMES).toBe(1800);
  });

  it("maps race frames to years", () => {
    expect(yearAt(0)).toBe(1990);
    expect(yearAt(44)).toBe(1990);
    expect(yearAt(45)).toBe(1991);
    expect(yearAt(1619)).toBe(2025);
    expect(yearAt(1620)).toBe(LAST_YEAR);
    expect(yearAt(1800)).toBe(LAST_YEAR);
  });

  it("ranks by count with stable canonical tie-break", () => {
    const provinces = ["北京", "天津", "河北"];
    const counts = { 北京: 5, 天津: 5, 河北: 9 };
    expect(rankProvinces(counts, provinces, 2)).toEqual([
      { province: "河北", count: 9 },
      { province: "北京", count: 5 },
    ]);
    expect(rankProvinces({ 北京: 3 }, provinces, 3)).toEqual([
      { province: "北京", count: 3 },
      { province: "天津", count: 0 },
      { province: "河北", count: 0 },
    ]);
  });
});

describe("raceMath", () => {
  it("scales bars against the year max", () => {
    expect(barWidthPct(910, 910)).toBe(100);
    expect(barWidthPct(455, 910)).toBe(50);
    expect(barWidthPct(10, 0)).toBe(0);
  });

  it("finishes the tween at 60% of the year interval", () => {
    expect(tweenBarWidth(10, 20, 100, 0)).toBeCloseTo(10, 6);
    expect(tweenBarWidth(10, 20, 100, 0.6)).toBeCloseTo(20, 6);
    expect(tweenBarWidth(10, 20, 100, 1)).toBeCloseTo(20, 6);
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/province.test.ts`
Expected: FAIL（模块不存在）。

- [ ] **Step 3: Implement the three modules**

`src/province/types.ts`：上面两个 interface。

`src/province/timeline.ts`：

```ts
export const INTRO_FRAMES = 120;
export const RACE_FRAMES = 1620;
export const OUTRO_FRAMES = 60;
export const TOTAL_FRAMES = INTRO_FRAMES + RACE_FRAMES + OUTRO_FRAMES; // 1800
export const FRAMES_PER_YEAR = 45;
export const FIRST_YEAR = 1990;
export const LAST_YEAR = 2026;
export const TOP_N = 12;

export const yearAt = (raceFrame: number): number => {
  if (raceFrame >= RACE_FRAMES) return LAST_YEAR;
  return FIRST_YEAR + Math.min(35, Math.floor(Math.max(0, raceFrame) / FRAMES_PER_YEAR));
};
```

`rankProvinces` 按 `count` 降序、`provinces` 数组下标升序稳定排序，缺值按 0，返回前 `n`。

`src/province/raceMath.ts`：

```ts
const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export const barWidthPct = (count: number, max: number): number =>
  max > 0 ? (count / max) * 100 : 0;

export const tweenBarWidth = (
  prev: number,
  curr: number,
  max: number,
  progress: number,
): number => {
  const p = clamp01(progress / 0.6);
  const eased = p * p * (3 - 2 * p);
  return barWidthPct(prev + (curr - prev) * eased, max);
};
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/province.test.ts`
Expected: PASS.

- [ ] **Step 5: Typecheck**

Run: `npx tsc --noEmit`
Expected: 无错误。

- [ ] **Step 6: Checkpoint**

Run: `npx vitest run tests/province.test.ts && npx tsc --noEmit`
Expected: PASS。Commit only if the user asked.

---

### Task 4: 方格地图布局与色阶

**Files:**
- Create: `src/province/tileLayout.ts`
- Create: `src/province/colors.ts`
- Test: `tests/provinceLayout.test.ts`

**Interfaces:**
- Produces:
  - `TILE_COLS = 8`、`TILE_ROWS = 9`
  - `Tile { province: string; col: number; row: number }`
  - `PROVINCES: readonly string[]`（31 个短名）
  - `TILES: readonly Tile[]`、`TILE_BY_PROVINCE: Readonly<Record<string, Tile>>`
  - `HEAT_BASE = theme.panel`、`HEAT_LOW = "#243052"`、`HEAT_HIGH = theme.gold`
  - `yearRange(counts: Record<string, number>): { min: number; max: number }`（忽略 0；全 0 返回 `{min:0,max:0}`）
  - `heatT(count: number, min: number, max: number): number`
  - `heatColor(count: number, min: number, max: number): string`

- [ ] **Step 1: Write the failing tests**

Create `tests/provinceLayout.test.ts`：

```ts
import { describe, expect, it } from "vitest";
import {
  PROVINCES,
  TILES,
  TILE_BY_PROVINCE,
  TILE_COLS,
  TILE_ROWS,
} from "../src/province/tileLayout";
import {
  HEAT_BASE,
  HEAT_HIGH,
  HEAT_LOW,
  heatColor,
  heatT,
  yearRange,
} from "../src/province/colors";

describe("tile layout", () => {
  it("covers all 31 provinces exactly once", () => {
    expect(PROVINCES).toHaveLength(31);
    expect(TILES).toHaveLength(31);
    expect(new Set(TILES.map((t) => t.province)).size).toBe(31);
    expect(new Set(TILES.map((t) => `${t.col},${t.row}`)).size).toBe(31);
    expect(new Set(TILES.map((t) => t.province))).toEqual(new Set(PROVINCES));
    expect(Object.keys(TILE_BY_PROVINCE)).toHaveLength(31);
  });

  it("keeps coordinates inside the grid", () => {
    for (const tile of TILES) {
      expect(tile.col).toBeGreaterThanOrEqual(0);
      expect(tile.col).toBeLessThan(TILE_COLS);
      expect(tile.row).toBeGreaterThanOrEqual(0);
      expect(tile.row).toBeLessThan(TILE_ROWS);
    }
  });
});

describe("heat scale", () => {
  it("ignores zeros when computing the year range", () => {
    expect(yearRange({ 广东: 910, 青海: 10, 北京: 0 })).toEqual({ min: 10, max: 910 });
    expect(yearRange({ 北京: 0 })).toEqual({ min: 0, max: 0 });
  });

  it("maps endpoints and handles degenerate ranges", () => {
    expect(heatT(10, 10, 910)).toBe(0);
    expect(heatT(910, 10, 910)).toBe(1);
    expect(heatT(0, 10, 910)).toBe(0);
    expect(heatT(5, 5, 5)).toBe(1);
  });

  it("uses a distinct base color for zero and the theme endpoints", () => {
    expect(HEAT_BASE).not.toBe(HEAT_LOW);
    expect(heatColor(0, 10, 910)).toBe(HEAT_BASE);
    expect(HEAT_HIGH).toBe("#F5C451");
  });
});
```

- [ ] **Step 2: Run tests to verify they fail**

Run: `npx vitest run tests/provinceLayout.test.ts`
Expected: FAIL（模块不存在）。

- [ ] **Step 3: Implement `tileLayout.ts` and `colors.ts`**

`tileLayout.ts`：`PROVINCES` 与 Task 1 相同的 31 个短名、行政区划顺序。
`TILES` 使用设计文档坐标：

```ts
export const TILES: readonly Tile[] = [
  { province: "黑龙江", col: 7, row: 0 },
  { province: "新疆", col: 1, row: 1 },
  { province: "内蒙古", col: 4, row: 1 },
  { province: "吉林", col: 7, row: 1 },
  { province: "青海", col: 2, row: 2 },
  { province: "甘肃", col: 3, row: 2 },
  { province: "宁夏", col: 4, row: 2 },
  { province: "山西", col: 5, row: 2 },
  { province: "辽宁", col: 7, row: 2 },
  { province: "西藏", col: 0, row: 3 },
  { province: "四川", col: 3, row: 3 },
  { province: "陕西", col: 4, row: 3 },
  { province: "河北", col: 5, row: 3 },
  { province: "北京", col: 6, row: 3 },
  { province: "天津", col: 7, row: 3 },
  { province: "云南", col: 2, row: 4 },
  { province: "重庆", col: 3, row: 4 },
  { province: "湖北", col: 4, row: 4 },
  { province: "河南", col: 5, row: 4 },
  { province: "山东", col: 6, row: 4 },
  { province: "贵州", col: 3, row: 5 },
  { province: "湖南", col: 4, row: 5 },
  { province: "安徽", col: 5, row: 5 },
  { province: "江苏", col: 6, row: 5 },
  { province: "上海", col: 7, row: 5 },
  { province: "广西", col: 4, row: 6 },
  { province: "江西", col: 5, row: 6 },
  { province: "浙江", col: 6, row: 6 },
  { province: "福建", col: 7, row: 6 },
  { province: "广东", col: 5, row: 7 },
  { province: "海南", col: 5, row: 8 },
];
```

`colors.ts` 用 Remotion 的 `interpolateColors`：

```ts
import { interpolateColors } from "remotion";
import { theme } from "../theme";

export const HEAT_BASE = theme.panel;
export const HEAT_LOW = "#243052";
export const HEAT_HIGH = theme.gold;

export const yearRange = (counts: Record<string, number>) => {
  const values = Object.values(counts).filter((n) => n > 0);
  if (values.length === 0) return { min: 0, max: 0 };
  return { min: Math.min(...values), max: Math.max(...values) };
};

export const heatT = (count: number, min: number, max: number): number => {
  if (count <= 0) return 0;
  if (max <= min) return 1;
  return Math.min(1, Math.max(0, Math.sqrt((count - min) / (max - min))));
};

export const heatColor = (count: number, min: number, max: number): string =>
  count <= 0
    ? HEAT_BASE
    : interpolateColors(heatT(count, min, max), [0, 1], [HEAT_LOW, HEAT_HIGH]);
```

- [ ] **Step 4: Run tests to verify they pass**

Run: `npx vitest run tests/provinceLayout.test.ts`
Expected: PASS.

- [ ] **Step 5: Typecheck**

Run: `npx tsc --noEmit`
Expected: 无错误。

- [ ] **Step 6: Checkpoint**

Run: `npx vitest run tests/provinceLayout.test.ts && npx tsc --noEmit`
Expected: PASS。Commit only if the user asked.

---

### Task 5: `ProvinceRace` 组合与视觉组件

**Files:**
- Create: `src/ProvinceRace.tsx`
- Create: `src/components/RaceIntro.tsx`
- Create: `src/components/RaceBars.tsx`
- Create: `src/components/ProvinceTileMap.tsx`
- Create: `src/components/RaceOutroBand.tsx`
- Modify: `src/Root.tsx`

**Interfaces:**
- Consumes: `ProvinceRaceData`、`yearAt`、`rankProvinces`、`tweenBarWidth`、`TILES`、`yearRange`、`heatColor`、`theme`、`SAFE`、`FONT`、`MONO_FONT`。
- Produces: Remotion 组合 id `ProvinceRace`，1800 帧，1080×1920，30fps。

组件 props：

```ts
RaceIntro: { total: number }
RaceBars: {
  ranked: RankedProvince[];
  current: Record<string, number>;
  previous: Record<string, number>;
  maxCount: number;
  progress: number;
}
ProvinceTileMap: { counts: Record<string, number> }
RaceOutroBand: { year: ProvinceYear; asOf: string }
```

- [ ] **Step 1: Implement `src/ProvinceRace.tsx`**

关键逻辑（其余为布局）：

```tsx
import rawData from "./data/province_race.json";

const data = rawData as ProvinceRaceData;
const frame = useCurrentFrame();
const raceFrame = Math.max(0, frame - INTRO_FRAMES);
const year = yearAt(raceFrame);
const yearIndex = year - data.firstYear;
const yearData = data.years[yearIndex];
const previousData = data.years[Math.max(0, yearIndex - 1)];
const progress =
  year === LAST_YEAR && raceFrame >= RACE_FRAMES
    ? Math.min(1, (raceFrame - RACE_FRAMES) / 20)
    : Math.min(1, (raceFrame - yearIndex * FRAMES_PER_YEAR) / FRAMES_PER_YEAR);
const ranked = rankProvinces(yearData.counts, data.provinces);
const maxCount = Math.max(...Object.values(yearData.counts));
```

- 片头：`frame < INTRO_FRAMES` 显示 `RaceIntro total={data.years[0].total}`。
- 正文：年份大字、`A股上市公司数量 · 省份排位赛`、`全国在上市 {yearData.total} 家`、
  `<RaceBars .../>`、事件标注（1990 上交所、1991 深交所、2004 中小板、2009 创业板、
  2019 科创板、2021 北交所）、`<ProvinceTileMap counts={yearData.counts}/>`、
  底部进度条（`raceFrame/RACE_FRAMES`）。
- 最后 60 帧：`<Sequence from={INTRO_FRAMES + RACE_FRAMES} durationInFrames={OUTRO_FRAMES}>`
  叠加 `<RaceOutroBand year={data.years[data.years.length - 1]} asOf={data.asOf}/>`，
  不切全屏片尾。
- 音频：与 `Top100Video` 相同（`staticFile("sky_high.mp3")`、`startFrom={17 * 30}`、
  音量包络 `[0,30,1740,1800] → [0,0.15,0.15,0]`）。

- [ ] **Step 2: Implement the four components**

- `RaceIntro`：标题 `A股上市公司数量`、金色 `省份排位赛`、`1990–2026`、
  `1990 年：全国只有 {total} 家上市公司`、小字 `数据来源：Wind`；居中排版。
- `RaceBars`：12 行；每行 `排名 | 省名 | 条 | 数量`；条宽用
  `tweenBarWidth(previous[p] ?? 0, current[p] ?? 0, maxCount, progress)`；
  **数量文字用 `current[p]`**；第 1 名金色、第 2–3 名暖金、其余蓝灰
  （`#4C7DFF`）；轨道色 `theme.bar`。
- `ProvinceTileMap`：`yearRange(counts)` 后逐格渲染；格色
  `heatColor(count, min, max)`；0 值格用 `HEAT_BASE`；每格显示省名（3 字名用 18px，
  其余 20px）和数量；容器宽约 762px、高约 462px（`TILE_W=90, TILE_H=46, GAP=6`）。
- `RaceOutroBand`：底部 `theme.panel` 半透明条；两行：
  `截至 {asOf} · 全国 {year.total} 家`、
  `广东 {counts.广东} · 浙江 {counts.浙江} · 江苏 {counts.江苏}`；
  底部小字 `数据来源：Wind · Music: Elektronomia - Sky High [NCS Release] · NoCopyrightSounds · ncs.io/skyhigh`；
  60 帧内淡入。

- [ ] **Step 3: Register the composition in `src/Root.tsx`**

```tsx
import { ProvinceRace } from "./ProvinceRace";
import { TOTAL_FRAMES as PROVINCE_TOTAL_FRAMES } from "./province/timeline";
```

在现有 `Composition` 旁新增：

```tsx
<Composition
  id="ProvinceRace"
  component={ProvinceRace}
  durationInFrames={PROVINCE_TOTAL_FRAMES}
  fps={30}
  width={1080}
  height={1920}
/>
```

- [ ] **Step 4: Typecheck**

Run: `npx tsc --noEmit`
Expected: 无错误。

- [ ] **Step 5: Render stills for visual verification**

Run:

```bash
npx remotion still src/index.ts ProvinceRace out/province-intro.png --frame=60
npx remotion still src/index.ts ProvinceRace out/province-1990.png --frame=120
npx remotion still src/index.ts ProvinceRace out/province-2000.png --frame=570
npx remotion still src/index.ts ProvinceRace out/province-2010.png --frame=1020
npx remotion still src/index.ts ProvinceRace out/province-2026.png --frame=1740
npx remotion still src/index.ts ProvinceRace out/province-last.png --frame=1799
```

Expected: 6 张 PNG 生成。逐张检查：
- 1990 帧：年份显示 1990，全国 9 家，上海 4、广东 2；地图 31 格齐全。
- 2000 帧：全国 1060 家，广东 124、上海 116。
- 2010 帧：全国 2041 家，广东 279、浙江 193。
- 2026/最后一帧：全国 5583 家，广东 910、浙江 756、江苏 743；底部署名条可见；
  最后帧仍显示 2026 排名表。
- 安全区内无遮挡，文字不溢出。

- [ ] **Step 6: Fix layout issues and re-render stills**

若发现溢出/字号过小/色阶不可辨，调整格尺寸、字号、条高后重跑 Step 5。
Expected: 六张图均清晰可读。

- [ ] **Step 7: Checkpoint**

Run: `npx tsc --noEmit && npx vitest run`
Expected: 全部 PASS。Commit only if the user asked.

---

### Task 6: 全片渲染与验收

**Files:**
- No new files（产物 `out/province_race_20261213.mp4`）。

**Interfaces:**
- Consumes: Task 1–5 的全部产物。
- Produces: 60 秒成片。

- [ ] **Step 1: Run the full test suite**

Run: `make test`
Expected: Python 测试、Vitest、`tsc --noEmit` 全部 PASS。

- [ ] **Step 2: Render the video**

Run:
```bash
make province-video CSV=data/wind_all_a_shares_20261213.csv AS_OF=2026-12-13
```
Expected: 输出 `out/province_race_20261213.mp4`。

- [ ] **Step 3: Verify container specs**

Run:
```bash
ffprobe -v error -select_streams v:0 \
  -show_entries stream=width,height,r_frame_rate,nb_frames \
  -show_entries format=duration,size \
  -of default=noprint_wrappers=1 out/province_race_20261213.mp4
```
Expected: `width=1080`、`height=1920`、`r_frame_rate=30/1`、`nb_frames=1800`、
`duration≈60.0`。

- [ ] **Step 4: Extract and inspect key frames**

Run:
```bash
ffmpeg -y -v error -ss 2 -i out/province_race_20261213.mp4 -frames:v 1 /tmp/pr-1990.png
ffmpeg -y -v error -ss 19 -i out/province_race_20261213.mp4 -frames:v 1 /tmp/pr-2000.png
ffmpeg -y -v error -ss 34 -i out/province_race_20261213.mp4 -frames:v 1 /tmp/pr-2010.png
ffmpeg -y -v error -ss 58.5 -i out/province_race_20261213.mp4 -frames:v 1 /tmp/pr-2026.png
ffmpeg -y -v error -ss 59.9 -i out/province_race_20261213.mp4 -frames:v 1 /tmp/pr-last.png
```
Expected: 帧内容与 Task 5 的 still 一致；2026 帧与最后一帧的排名表相同。

- [ ] **Step 5: Spot-check numbers against the CSV**

Run:
```bash
python3 - <<'PY'
import csv, collections
from datetime import date
rows=list(csv.DictReader(open('data/wind_all_a_shares_20261213.csv',encoding='utf-8-sig')))
for y in (1990,2000,2010):
    d=date(y,12,31)
    c=collections.Counter(r['注册地省份'] for r in rows if date.fromisoformat(r['上市日期'])<=d and (not r['退市日期'].strip() or date.fromisoformat(r['退市日期'])>d))
    print(y, sum(c.values()), c.most_common(3))
PY
```
Expected: `1990 9 [('上海',4),('广东',2),('辽宁',1)]`、
`2000 1060 [('广东',124),('上海',116),('北京',69)]`、
`2010 2041 [('广东',279),('浙江',193),('北京',179)]`；与画面数字一致。

- [ ] **Step 6: Final acceptance checklist**

- [ ] 60.0s / 1080×1920 / 1800 帧。
- [ ] 片头显示“1990 年：全国只有 9 家上市公司”。
- [ ] 最后 2 秒仍是 2026 排名表，署名条含 Wind 与 NCS。
- [ ] 31 格地图齐全，省名与数量可辨。
- [ ] 抽检 1990/2000/2010/2026 的合计与前三名与 CSV 一致。
- [ ] 全片无预测/推荐性表述。

- [ ] **Step 7: Final checkpoint**

Run: `make test`
Expected: PASS。Commit only if the user asked.
