# A股成交额 TOP100 竖屏数据视频 Demo — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 用给定的 2026-12-04 A股成交额 TOP100 CSV，渲染一条 60 秒、1080×1920、纯数据呈现的竖屏 demo 视频。

**Architecture:** Python 把 CSV 转成带分页结构的 JSON；Remotion（React）读取 JSON，渲染标题卡、10 个每页 10 只的榜单页和片尾；Python 合成一条低音量 BGM；ffmpeg/Remotion 输出 MP4。

**Tech Stack:** Python 3.13 + unittest + numpy；Node 26 + Remotion 4.0.548 + React 19 + TypeScript 5.9 + Vitest；ffmpeg 8。

**Spec:** `docs/superpowers/specs/2026-12-05-a-share-top100-video-design.md`

## Global Constraints

- 成品规格：1080×1920，30fps，1800 帧（60.0 秒），H.264 MP4。
- 时间轴：0–120 帧标题卡；120–1620 帧十个榜单页，每页 150 帧（5 秒）；1620–1800 帧片尾。
- 榜单顺序：`91–100 → 81–90 → … → 1–10`；每页内按排名升序；共 10 页、100 只，不重不漏。
- 每页 4 列：排名 / 证券简称 / 成交额（亿元）/ 涨跌幅（%）；不显示换手率、成交量、收盘价、代码。
- 配色：红涨 `#FF4D4F`、绿跌 `#00C48C`、零涨跌 `#8A93A6`（A 股语义）。
- 文案：只读数字与排名；禁止“退潮、切换、资金流向、原因、后市、推荐”等解释性或预测性表述。
- 声音：仅低音量 BGM，无人声、无 TTS。
- 片尾固定文案：`数据来源：Wind · 2026-12-04` / `仅作数据展示`。
- 所有数字必须来自 `wind_a_top100_amount_20261204.csv`；不得引入外部数据。
- 输出：`out/a_share_top100_20261204_demo.mp4`。

## Review Focus

- CSV 带 UTF-8 BOM、数字含负值和小数：解析必须稳定，且恰好 100 行 → Task 1 的测试。
- 分页顺序与完整性（91–100 必须在最前，1–10 在最后，排名不重不漏）→ Task 1 的测试。
- 长简称（如“宇树科技-W”）和大数字（252.97 亿、+10.02%）在 1080 宽内不溢出、不遮挡 → Task 4 的静帧检查。
- 红涨绿跌语义与零值中性色 → Task 3 的单元测试 + Task 4 静帧检查。
- BGM 必须约 60 秒、不削波，且最终 MP4 含音频流 → Task 5 的测试 + Task 6 的 ffprobe。

---

### Task 1: CSV → 分页 JSON

**Files:**
- Create: `scripts/__init__.py`
- Create: `scripts/build_data.py`
- Create: `tests/__init__.py`
- Create: `tests/test_build_data.py`
- Create: `.gitignore`
- Create: `src/data/top100.json`（由脚本生成）

**Interfaces:**
- Produces: `build(csv_path: Path) -> dict`，返回以下结构：

```json
{
  "date": "2026-12-04",
  "source": "Wind",
  "count": 100,
  "totalAmount": 6045.1855,
  "top10Share": 25.89,
  "upCount": 28,
  "downCount": 72,
  "flatCount": 0,
  "pages": [
    {
      "rangeLabel": "91–100",
      "stocks": [
        {"rank": 91, "name": "中国长城", "amount": 33.567, "changePct": 10.0155}
      ]
    }
  ]
}
```

- `pages` 顺序为 `91–100, 81–90, … , 1–10`；`rangeLabel` 使用 en dash `–`（U+2013）。
- CLI：`python3 -m scripts.build_data --csv wind_a_top100_amount_20261204.csv --out src/data/top100.json`

- [ ] **Step 1: 初始化仓库与忽略文件**

```bash
cd /Users/hzliangbin/mycode/top100
git init
```

`.gitignore`：

```gitignore
node_modules/
out/
.remotion/
.DS_Store
*.log
```

- [ ] **Step 2: 写失败测试**

`tests/test_build_data.py`：

```python
import sys
import unittest
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from scripts.build_data import build

CSV = ROOT / "wind_a_top100_amount_20261204.csv"


class BuildDataTest(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.data = build(CSV)

    def test_count_and_pages(self):
        self.assertEqual(self.data["count"], 100)
        self.assertEqual(len(self.data["pages"]), 10)
        self.assertTrue(all(len(p["stocks"]) == 10 for p in self.data["pages"]))

    def test_overview_numbers(self):
        self.assertAlmostEqual(self.data["totalAmount"], 6045.19, delta=0.01)
        self.assertEqual(self.data["upCount"], 28)
        self.assertEqual(self.data["downCount"], 72)
        self.assertAlmostEqual(self.data["top10Share"], 25.9, delta=0.05)

    def test_page_order(self):
        labels = [p["rangeLabel"] for p in self.data["pages"]]
        self.assertEqual(labels[0], "91–100")
        self.assertEqual(labels[-1], "1–10")
        self.assertEqual(
            [s["rank"] for s in self.data["pages"][0]["stocks"]],
            list(range(91, 101)),
        )
        self.assertEqual(
            [s["rank"] for s in self.data["pages"][-1]["stocks"]],
            list(range(1, 11)),
        )

    def test_all_ranks_once(self):
        ranks = sorted(s["rank"] for p in self.data["pages"] for s in p["stocks"])
        self.assertEqual(ranks, list(range(1, 101)))

    def test_fields(self):
        first = self.data["pages"][0]["stocks"][0]
        self.assertEqual(set(first), {"rank", "name", "amount", "changePct"})
        self.assertEqual(first["name"], "中国长城")
        self.assertAlmostEqual(first["amount"], 33.567, places=3)
        self.assertAlmostEqual(first["changePct"], 10.0155, places=4)


if __name__ == "__main__":
    unittest.main()
```

- [ ] **Step 3: 运行测试确认失败**

Run: `python3 -m unittest tests.test_build_data -v`
Expected: FAIL / ERROR，提示找不到 `scripts.build_data`。

- [ ] **Step 4: 实现数据转换**

`scripts/build_data.py` 要点：

```python
import argparse
import csv
import json
from pathlib import Path


def build(csv_path: Path) -> dict:
    with csv_path.open(encoding="utf-8-sig", newline="") as f:
        rows = list(csv.DictReader(f))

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
```

再加 `main()`：argparse 接收 `--csv` 和 `--out`，写出 `json.dumps(data, ensure_ascii=False, indent=2)`，并自动创建输出目录。`src/data/` 目录由脚本创建。

- [ ] **Step 5: 运行测试确认通过**

Run: `python3 -m unittest tests.test_build_data -v`
Expected: 5 tests PASS。

- [ ] **Step 6: 生成 JSON 并抽查**

```bash
python3 -m scripts.build_data --csv wind_a_top100_amount_20261204.csv --out src/data/top100.json
python3 -c "import json; d=json.load(open('src/data/top100.json')); print(d['pages'][0]['rangeLabel'], d['pages'][-1]['rangeLabel'], d['count'])"
```

Expected: `91–100 1–10 100`

- [ ] **Step 7: Commit**

```bash
git add .gitignore scripts tests src/data/top100.json
git commit -m "feat: build paginated top100 JSON from CSV"
```

---

### Task 2: Remotion 脚手架

**Files:**
- Create: `package.json`
- Create: `tsconfig.json`
- Create: `src/index.ts`
- Create: `src/Root.tsx`
- Create: `src/Top100Video.tsx`（占位，Task 4 替换）
- Create: `src/types.ts`

**Interfaces:**
- Produces: composition id `Top100`，1080×1920，30fps，1800 帧；入口 `src/index.ts`。
- Produces: `Top100Data` / `Page` / `Stock` 类型（见 Task 1 JSON 结构）。

- [ ] **Step 1: 写项目配置**

`package.json`：

```json
{
  "name": "a-share-top100-video",
  "private": true,
  "version": "0.1.0",
  "scripts": {
    "dev": "remotion studio src/index.ts",
    "test": "vitest run",
    "composition": "remotion compositions src/index.ts",
    "render": "remotion render src/index.ts Top100 out/a_share_top100_20261204_demo.mp4",
    "still": "remotion still src/index.ts Top100"
  },
  "dependencies": {
    "@remotion/cli": "4.0.548",
    "react": "^19.3.1",
    "react-dom": "^19.3.1",
    "remotion": "4.0.548"
  },
  "devDependencies": {
    "@types/react": "^19.0.0",
    "@types/react-dom": "^19.0.0",
    "typescript": "^5.9.3",
    "vitest": "^5.1.2"
  }
}
```

`tsconfig.json`：

```json
{
  "compilerOptions": {
    "target": "ES2022",
    "module": "ES2022",
    "moduleResolution": "Bundler",
    "jsx": "react-jsx",
    "strict": true,
    "esModuleInterop": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "noEmit": true
  },
  "include": ["src", "tests"]
}
```

- [ ] **Step 2: 写入口与占位组件**

`src/types.ts`：

```ts
export interface Stock {
  rank: number;
  name: string;
  amount: number;
  changePct: number;
}

export interface Page {
  rangeLabel: string;
  stocks: Stock[];
}

export interface Top100Data {
  date: string;
  source: string;
  count: number;
  totalAmount: number;
  top10Share: number;
  upCount: number;
  downCount: number;
  flatCount: number;
  pages: Page[];
}
```

`src/Top100Video.tsx` 占位：

```tsx
import { AbsoluteFill } from "remotion";

export const Top100Video = () => <AbsoluteFill style={{ backgroundColor: "#0B0E14" }} />;
```

`src/Root.tsx`：

```tsx
import { Composition } from "remotion";
import { Top100Video } from "./Top100Video";

export const RemotionRoot = () => (
  <Composition
    id="Top100"
    component={Top100Video}
    durationInFrames={1800}
    fps={30}
    width={1080}
    height={1920}
  />
);
```

`src/index.ts`：

```ts
import { registerRoot } from "remotion";
import { RemotionRoot } from "./Root";

registerRoot(RemotionRoot);
```

- [ ] **Step 3: 安装依赖**

Run: `npm install`
Expected: 安装成功，生成 `package-lock.json`。

- [ ] **Step 4: 验证 composition 注册**

Run: `npx remotion compositions src/index.ts`
Expected: 列表包含 `Top100`，尺寸 `1080x1920`，1800 帧，30fps。

若 Chromium 下载失败，设置：`export REMOTION_BROWSER_EXECUTABLE="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"` 后重试。

- [ ] **Step 5: Commit**

```bash
git add package.json package-lock.json tsconfig.json src/index.ts src/Root.tsx src/Top100Video.tsx src/types.ts
git commit -m "chore: scaffold remotion composition"
```

---

### Task 3: 格式化与时间轴工具

**Files:**
- Create: `src/format.ts`
- Create: `src/timeline.ts`
- Create: `tests/format.test.ts`

**Interfaces:**
- Produces: `formatAmount(n: number): string` — 两位小数，无单位。
- Produces: `formatChange(n: number): string` — 带符号与 `%`；零值无符号。
- Produces: `changeColor(n: number): string` — 返回红/绿/中性色。
- Produces: `rangeLabel(lower: number, upper: number): string` — `91–100`。
- Produces: `INTRO_FRAMES = 120`, `PAGE_FRAMES = 150`, `OUTRO_FRAMES = 180`, `TOTAL_FRAMES = 1800`, `pageStartFrame(pageIndex: number): number`。

- [ ] **Step 1: 写失败测试**

`tests/format.test.ts`：

```ts
import { describe, expect, it } from "vitest";
import { changeColor, formatAmount, formatChange, rangeLabel } from "../src/format";
import { INTRO_FRAMES, PAGE_FRAMES, pageStartFrame } from "../src/timeline";

describe("formatAmount", () => {
  it("keeps two decimals", () => {
    expect(formatAmount(33.567)).toBe("33.57");
    expect(formatAmount(252.9746)).toBe("252.97");
  });
});

describe("formatChange", () => {
  it("adds sign for positive and keeps negative", () => {
    expect(formatChange(10.0155)).toBe("+10.02%");
    expect(formatChange(-9.9851)).toBe("-9.99%");
    expect(formatChange(0)).toBe("0.00%");
  });
});

describe("changeColor", () => {
  it("uses A-share semantics", () => {
    expect(changeColor(0.01)).toBe("#FF4D4F");
    expect(changeColor(-0.01)).toBe("#00C48C");
    expect(changeColor(0)).toBe("#8A93A6");
  });
});

describe("rangeLabel", () => {
  it("uses en dash", () => {
    expect(rangeLabel(91, 100)).toBe("91–100");
  });
});

describe("timeline", () => {
  it("maps pages to frames", () => {
    expect(INTRO_FRAMES).toBe(120);
    expect(PAGE_FRAMES).toBe(150);
    expect(pageStartFrame(0)).toBe(120);
    expect(pageStartFrame(9)).toBe(1470);
  });
});
```

- [ ] **Step 2: 运行测试确认失败**

Run: `npm test`
Expected: FAIL，模块不存在。

- [ ] **Step 3: 实现**

`src/format.ts`：

```ts
export const formatAmount = (n: number): string => n.toFixed(2);

export const formatChange = (n: number): string =>
  `${n > 0 ? "+" : ""}${n.toFixed(2)}%`;

export const changeColor = (n: number): string =>
  n > 0 ? "#FF4D4F" : n < 0 ? "#00C48C" : "#8A93A6";

export const rangeLabel = (lower: number, upper: number): string =>
  `${lower}–${upper}`;
```

`src/timeline.ts`：

```ts
export const INTRO_FRAMES = 120;
export const PAGE_FRAMES = 150;
export const OUTRO_FRAMES = 180;
export const TOTAL_FRAMES = 1800;

export const pageStartFrame = (pageIndex: number): number =>
  INTRO_FRAMES + pageIndex * PAGE_FRAMES;
```

- [ ] **Step 4: 运行测试确认通过**

Run: `npm test`
Expected: 全部 PASS。

- [ ] **Step 5: Commit**

```bash
git add src/format.ts src/timeline.ts tests/format.test.ts
git commit -m "feat: add formatting and timeline helpers"
```

---

### Task 4: 标题卡、榜单页、片尾

**Files:**
- Create: `src/theme.ts`
- Create: `src/components/TitleCard.tsx`
- Create: `src/components/RankPage.tsx`
- Create: `src/components/Outro.tsx`
- Modify: `src/Top100Video.tsx`

**Interfaces:**
- `TitleCard({ data }: { data: Top100Data })`
- `RankPage({ page, date, globalMaxAmount }: { page: Page; date: string; globalMaxAmount: number })`
- `Outro({ data }: { data: Top100Data })`
- `Top100Video(): React.FC` — 读取 `src/data/top100.json`，按 120 + 150×i 排列 10 页，末尾 180 帧片尾。

- [ ] **Step 1: 写主题常量**

`src/theme.ts`：

```ts
export const theme = {
  bg: "#0B0E14",
  panel: "#151B28",
  text: "#F2F4F8",
  muted: "#8A93A6",
  divider: "#242C3D",
  bar: "#2A3550",
  up: "#FF4D4F",
  down: "#00C48C",
  neutral: "#8A93A6",
  gold: "#F5C451",
} as const;

export const FONT =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

export const MONO_FONT =
  '"SF Mono", "Menlo", "PingFang SC", "Hiragino Sans GB", monospace';
```

`MONO_FONT` 只用于数字，需保留中文字体回退。

- [ ] **Step 2: 实现标题卡**

`src/components/TitleCard.tsx` 规格：

- 全屏深色背景，居中排版。
- 小字：`2026-12-04 · A股成交额 TOP100`（30px，`theme.muted`，字距 2px）。
- 主标题两行：`A股成交额` / `TOP 100`（96px，700，`theme.text`，行高 1.05）。
- 三条统计块（横向，背景 `theme.panel`，圆角 20，内边距 28×36）：
  - `合计成交额` + `${formatAmount(data.totalAmount)} 亿元`
  - `上涨 / 下跌` + `${data.upCount} / ${data.downCount}`
  - `Top10 占比` + `${data.top10Share.toFixed(1)}%`
- 用 `useCurrentFrame()` + `spring({ fps, frame: frame - 8, config: { damping: 200 } })` 做淡入与 24px 上移；统计块错峰 6 帧。
- 所有文字必须带 `fontFamily: FONT`。

- [ ] **Step 3: 实现榜单页**

`src/components/RankPage.tsx` 规格：

- 容器：`padding: "110px 72px"`，透明背景（由父级提供）。
- 顶部：日期行 `${date} · A股成交额 TOP100`（28px，muted）；标题 `第 {page.rangeLabel} 名`（56px，700）；下方 1px 分隔线。
- 列头：grid `110px 300px 1fr 190px`，四列 `排名 / 简称 / 成交额(亿元) / 涨跌幅`（26px，muted），下边框。
- 10 行，每行 grid 同列宽，高度 120px，垂直居中，下边框 `theme.divider`：
  - 排名：40px，tabular-nums；`rank <= 3` 用 `theme.gold`，否则 `theme.muted`。
  - 简称：42px，600，`whiteSpace: "nowrap"`，`overflow: "hidden"`，`textOverflow: "ellipsis"`。
  - 成交额：38px，tabular-nums；下方 6px 横条，宽度 `${(amount / globalMaxAmount) * 100}%`，颜色 `theme.bar`，轨道背景 `theme.panel`。
  - 涨跌幅：40px，700，右对齐，颜色 `changeColor(changePct)`，文本 `formatChange(changePct)`。
- 动画：每行 `spring({ fps, frame: Math.max(0, frame - 14 - index * 3), config: { damping: 200, mass: 0.6 } })`，opacity 0→1，translateY 30→0；页面进入前 10 帧整体从 translateY 60 滑入并淡入，最后 10 帧淡出。
- 所有数字使用 `fontVariantNumeric: "tabular-nums"`。

- [ ] **Step 4: 实现片尾**

`src/components/Outro.tsx` 规格：

- 居中三行：`数据来源`（32px，muted）、`Wind · 2026-12-04`（52px，700）、`仅作数据展示`（30px，muted）。
- 从第 0 帧开始 12 帧淡入，无其他动效。

- [ ] **Step 5: 组装视频**

`src/Top100Video.tsx`：

```tsx
import { AbsoluteFill, Sequence } from "remotion";
import rawData from "./data/top100.json";
import type { Top100Data } from "./types";
import { TitleCard } from "./components/TitleCard";
import { RankPage } from "./components/RankPage";
import { Outro } from "./components/Outro";
import { INTRO_FRAMES, OUTRO_FRAMES, PAGE_FRAMES } from "./timeline";
import { FONT, theme } from "./theme";

const data = rawData as Top100Data;
const globalMaxAmount = Math.max(
  ...data.pages.flatMap((p) => p.stocks.map((s) => s.amount)),
);

export const Top100Video = () => (
  <AbsoluteFill style={{ backgroundColor: theme.bg, fontFamily: FONT }}>
    <Sequence durationInFrames={INTRO_FRAMES}>
      <TitleCard data={data} />
    </Sequence>
    {data.pages.map((page, index) => (
      <Sequence
        key={page.rangeLabel}
        from={INTRO_FRAMES + index * PAGE_FRAMES}
        durationInFrames={PAGE_FRAMES}
      >
        <RankPage page={page} date={data.date} globalMaxAmount={globalMaxAmount} />
      </Sequence>
    ))}
    <Sequence
      from={INTRO_FRAMES + data.pages.length * PAGE_FRAMES}
      durationInFrames={OUTRO_FRAMES}
    >
      <Outro data={data} />
    </Sequence>
  </AbsoluteFill>
);
```

BGM 在 Task 5 加入。

- [ ] **Step 6: 类型检查并渲染静帧目视检查**

```bash
npx tsc --noEmit
mkdir -p out
npx remotion still src/index.ts Top100 out/still-02s.png --frame=60
npx remotion still src/index.ts Top100 out/still-07s.png --frame=200
npx remotion still src/index.ts Top100 out/still-51s.png --frame=1530
npx remotion still src/index.ts Top100 out/still-57s.png --frame=1710
```

Expected：`tsc` 无输出；随后：
- `still-02s.png`：标题 + 三条统计块，数字 `6045.19 亿元`、`28 / 72`、`25.9%`。
- `still-07s.png`：`第 91–100 名` 页面，10 行，首行中国长城 `33.57` `+10.02%`，末行中京电子 `31.00` `-9.99%`。
- `still-51s.png`：`第 1–10 名` 页面，首行中际旭创 `252.97` `-9.12%`。
- `still-57s.png`：片尾 `Wind · 2026-12-04`。
- 四张图中所有文字/数字不溢出、不重叠；涨跌颜色符合红涨绿跌。

使用 Read 工具查看四张 PNG；不符合则调整字号/列宽后重渲染。

- [ ] **Step 7: Commit**

```bash
git add src/theme.ts src/components src/Top100Video.tsx
git commit -m "feat: render title, paginated rank pages, and outro"
```

---

### Task 5: BGM 合成与接入

**Files:**
- Create: `scripts/make_bgm.py`
- Create: `tests/test_make_bgm.py`
- Create: `public/bgm.wav`（由脚本生成）
- Modify: `src/Top100Video.tsx`

**Interfaces:**
- Produces: `make_bgm(out_path: Path, duration_seconds: float = 60.0, sample_rate: int = 44100) -> None`。
- 输出：44.1kHz、16-bit、双声道 WAV，时长 60.0 秒。
- `Top100Video` 使用 `<Audio src={staticFile("bgm.wav")} volume={0.14} />`。

- [ ] **Step 1: 写失败测试**

`tests/test_make_bgm.py`：

```python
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
```

- [ ] **Step 2: 运行测试确认失败**

Run: `python3 -m unittest tests.test_make_bgm -v`
Expected: ERROR，模块不存在。

- [ ] **Step 3: 实现 BGM**

`scripts/make_bgm.py` 要点：

- 4 个和弦各 15 秒：A minor `(110, 164.81, 220, 261.63, 329.63)`、F major `(87.31, 130.81, 174.61, 220, 261.63)`、C major `(130.81, 196, 261.63, 329.63, 392)`、G major `(98, 146.83, 196, 246.94, 293.66)`。
- 每个和弦段：各频率正弦波叠加，每音幅度 `0.18 / len(chord)`；段首/段尾各 2 秒 raised-cosine 淡入淡出，段间重叠 1 秒。
- 轻微音量起伏 `1 + 0.03 * sin(2π * 0.1 * t)`。
- 双声道：右声道频率乘 1.001，左声道原频率。
- 全局 2 秒淡入、3 秒淡出；归一化到峰值 0.22。
- 用 `wave` 写 int16 交错立体声。

- [ ] **Step 4: 运行测试确认通过**

Run: `python3 -m unittest tests.test_make_bgm -v`
Expected: PASS。

- [ ] **Step 5: 生成 60 秒 BGM 并验证文件**

```bash
python3 -m scripts.make_bgm public/bgm.wav
ffprobe -v error -show_entries stream=codec_name,sample_rate,channels,duration -of default=nw=1 public/bgm.wav
```

Expected: `pcm_s16le`，44100 Hz，2 channels，duration ≈ 60.0。

- [ ] **Step 6: 接入 Remotion**

在 `src/Top100Video.tsx` 的 imports 中加入：

```tsx
import { AbsoluteFill, Audio, Sequence, staticFile } from "remotion";
```

在 `<AbsoluteFill>` 末尾、`</AbsoluteFill>` 之前加入：

```tsx
<Audio src={staticFile("bgm.wav")} volume={0.14} />
```

- [ ] **Step 7: Commit**

```bash
git add scripts/make_bgm.py tests/test_make_bgm.py public/bgm.wav src/Top100Video.tsx
git commit -m "feat: synthesize ambient BGM and add audio track"
```

---

### Task 6: 渲染 demo 与验收

**Files:**
- Create: `out/a_share_top100_20261204_demo.mp4`
- Create: `out/final-*.png`（抽帧检查）

**Interfaces:**
- Consumes: Task 1 JSON、Task 4 视觉组件、Task 5 BGM。

- [ ] **Step 1: 先跑全部单元测试**

```bash
python3 -m unittest discover tests -v
npm test
```

Expected: Python 6 tests PASS；Vitest 5 tests PASS。

- [ ] **Step 2: 渲染完整视频**

```bash
mkdir -p out
npm run render
```

Expected: 生成 `out/a_share_top100_20261204_demo.mp4`，无报错。

- [ ] **Step 3: 校验编码参数**

```bash
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height,r_frame_rate,nb_frames -of default=nw=1 out/a_share_top100_20261204_demo.mp4
ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,duration -of default=nw=1 out/a_share_top100_20261204_demo.mp4
```

Expected：
- 视频：`h264`，`1080`，`1920`，`30/1`，`1800` 帧。
- 音频：`aac`，duration ≈ 60.0。

- [ ] **Step 4: 从成片抽帧检查**

```bash
ffmpeg -y -ss 2 -i out/a_share_top100_20261204_demo.mp4 -frames:v 1 out/final-02s.png
ffmpeg -y -ss 7 -i out/a_share_top100_20261204_demo.mp4 -frames:v 1 out/final-07s.png
ffmpeg -y -ss 51 -i out/a_share_top100_20261204_demo.mp4 -frames:v 1 out/final-51s.png
ffmpeg -y -ss 57 -i out/a_share_top100_20261204_demo.mp4 -frames:v 1 out/final-57s.png
```

用 Read 工具查看四张图，确认与 Task 4 静帧一致，且转场后无黑帧、无重叠残影。

- [ ] **Step 5: 抽查数字**

对照 CSV 抽查：
- 第 1 名中际旭创 252.97 亿 / -9.12%
- 第 91 名中国长城 33.57 亿 / +10.02%
- 第 100 名中京电子 31.00 亿 / -9.99%
- 标题卡合计 6045.19 亿、28 / 72、25.9%

- [ ] **Step 6: Commit 源码（不含 out/）**

```bash
git add -A
git commit -m "chore: finalize top100 demo video assets"
```

`out/` 已被 `.gitignore` 忽略；成品 MP4 留在本地作为交付物。

---

## 交付说明

- 成品：`out/a_share_top100_20261204_demo.mp4`（约 60 秒，1080×1920，30fps，含 BGM）。
- 可复用：替换 CSV 后重跑 `scripts/build_data.py`，再执行 `npm run render` 即可生成新一期。
- 明确未做：逐只股票配音、板块归因、自动日更、平台发布。
