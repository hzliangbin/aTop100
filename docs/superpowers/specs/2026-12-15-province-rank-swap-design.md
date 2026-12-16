# ProvinceRace 排名换位平滑 · 设计（增量）

日期：2026-12-15
关联：`docs/superpowers/specs/2026-12-14-province-race-design.md`

## 意图与为什么

现有 `ProvinceRace` 的柱条宽度在每年区间前 60% 内平滑过渡，但 Top12 的排名顺序在年份边界瞬间重排：
`RaceBars` 按 `rankProvinces(yearData.counts, …)` 的数组顺序渲染 flex 列，行没有垂直动画；
进出 Top12 的省份瞬间出现/消失；数字 `{item.count}` 也立刻跳到新年的值。
数据里 36 个年度切换有 29 个发生换位，1992–1997 连续多年 12 行里 10 行换位。

参考三个开源项目（2026-12-15 已核对源码）：

- `hatemhosny/racing-bars`（`src/lib/renderer/render-frame.ts`）：以 name 为 key 的 data join；
  新进榜的条从榜外槽位（`topN+1` 下方）滑入，掉榜的滑出到底部；数值标签用 `d3.interpolate` count-up。
- `Jannchie/anichart.js`（`src/core/chart/BarChart.ts`）：按帧预计算排名索引（榜外记作 `itemCount`）
  后高斯卷积平滑；alpha 在边界淡入淡出；上升中的 bar 排到最上层（`isUp`）减少交叉遮挡。
- `PrinceWangZii/data-ranking-video`（`VideoComposition.tsx`）：绝对定位（`top = pos * rowHeight`）、
  `alpha = clamp(topN - pos)` 边界淡出、`tabular-nums`、sigmoid 软排名（未采用，见方案对比）。
- `Jannchie/anichart-remotion` 只是 Canvas→Remotion 适配器（`delayRender` + 每帧 `stage.render()`）；
  现有 Remotion DOM 组合原生导出视频，无需改动。

## 目标 / 非目标

目标：

- 每年区间内，Top12 行按排名槽位平滑移动（上/下），进度 0.6 时到位并保持到区间结束。
- 进出 Top12 的行从榜外槽位滑入/滑出，同时 alpha 0→1 / 1→0。
- 过渡期间数字从旧年值 count-up 到新年值；过渡结束后与目标年快照完全一致。
- 上升行叠在下降行之上。
- 纯函数实现，Vitest 覆盖。

非目标 / 反目标：

- 不改数据管线、`province_race.json`、时间轴（1800 帧 / 45 帧每年）。
- 不改地图、全国合计、进度条、intro/outro、BGM、Top100 组合。
- 不改 `tweenBarWidth` 的行为（现有测试保留）。
- 不引入新依赖；不做 sigmoid 软排名或高斯预计算。
- 静止段（progress ≥ 0.6 与年份边界）必须与目标年快照逐项一致（名次、条宽、数字、顺序）。

## 对 2026-12-14 设计的一条修订

原设计写「所有可见数字（柱条数量、…、TOP12 排序）一律取当前目标年份的精确快照，不做数值插值」。
本次允许**柱条数量与排名位置在前 60% 过渡期内**做视觉插值（count-up / 槽位移动），
到 0.6 进度时精确落在目标年快照；地图、全国合计仍取目标年快照、不插值。

## 方案对比

- **A. 键控槽位插值（已采用）**：每个省一个连续槽位 = 上一年排名位置 → 当前年排名位置，
  榜外统一记 `TOP_N`；平滑缓动；绝对定位；alpha 边界淡出；count-up；上升置顶。
- B. sigmoid 软排名（data-ranking-video 原样）：数值插值 + `Σ sigmoid((v_j - v_i)/TEMP)`。
  1990–91 Top12 含 7 个 0 值并列省，并列位置重合需特判；TEMP 需调参。未采用。
- C. 高斯平滑排名预计算（anichart 式）：按帧预计算排名索引再卷积；多一套预计算与 σ 调参。未采用。

## 设计

### 纯函数（`src/province/raceMath.ts`）

```ts
export interface RaceRow {
  province: string;
  position: number;      // 连续槽位 0..topN
  prevPosition: number;  // 整数槽位，榜外 = topN
  currPosition: number;
  count: number;         // 四舍五入的过渡数字
  width: number;         // tweenBarWidth(...) 百分比
  alpha: number;         // clamp01(topN - position)
  rank: number;          // min(topN, round(position) + 1)
  rising: boolean;       // currPosition < prevPosition
}

export const SWAP_TWEEN = 0.6; // 与条宽一致的 60% 年区间

export const raceRows = (
  previous: Record<string, number>,
  current: Record<string, number>,
  provinces: string[],
  progress: number,
  topN = TOP_N,
): RaceRow[]
```

- 排序：全量 31 省按 `rankProvinces(counts, provinces, provinces.length)` 排序，槽位 `min(index, topN)`。
- 候选集：任一快照槽位 < `topN` 的省份（两年都在榜外的不可见，不返回）。
- 缓动：`p = clamp01(progress / 0.6)`，`eased = p*p*(3-2*p)`（与 `tweenBarWidth` 相同）。
- `position = prevSlot + (currSlot - prevSlot) * eased`。
- `alpha = clamp01(topN - position)`；`rank = min(topN, round(position) + 1)`。
- `count = round(prevCount + (currCount - prevCount) * eased)`。
- `width = tweenBarWidth(prevCount, currCount, prevMax, currMax, progress)`；
  `prevMax/currMax` 在函数内从两份计数取最大值；现有 `tweenBarWidth` 不动。
- `rising = currSlot < prevSlot`（用于 z-index 置顶）。

### 组件（`src/components/RaceBars.tsx`）

- props 改为 `{ provinces, current, previous, progress }`；移除 `ranked`、`maxCount`。
  `ProvinceRace.tsx` 传 `provinces={data.provinces}`，不再自行计算 `ranked`/`maxCount`。
- 容器：`position: relative; height: 640 (TOP_N*46 + (TOP_N-1)*8); overflow: hidden`。
  行高 46、间距 8、行距 54（`PITCH`），与现在 flex 布局总高一致；`overflow: hidden`
  让进出场的行在列表边缘被裁切，不压到下方事件文案。
- 每行：`position: absolute; left: 0; right: 0; height: 46;
  transform: translateY(position * 54)px; opacity: alpha; zIndex: rising ? 2 : 1`；
  内部 flex 结构与现有样式不变。
- 颜色/字重按视觉 `rank`：第 1 金、第 2–3 暖金、其余蓝；名次列显示 `rank`；
  数量列显示 `count` 并加 `fontVariantNumeric: "tabular-nums"`。
- 只渲染 `alpha > 0` 的行；DOM 顺序按 `rising` 再按 `position`，保证交叉时上升行在上层。

### 文档

- README 不需要改（属于面板内部动画细节）。

## 测试与验收

- Vitest（`tests/province.test.ts` 扩展或新文件）：
  - p=0 槽位=上年；p≥0.6 槽位=当年；中点为平滑缓动值。
  - Enter：上年榜外 → 当年榜内，p=0 `alpha=0`、`position=topN`，p≥0.6 `alpha=1`。
  - Exit：反向，p≥0.6 `alpha=0`。
  - 并列/0 值年份（1990）仍按稳定排序出 12 行。
  - `count` 在 p=0/0.3/0.6 的取整值；p≥0.6 等于当年 count。
  - `width` 与现有 `tweenBarWidth` 一致；`rising` 标志正确。
  - `rank` 跨位时为 `min(topN, round(position)+1)`。
- `make test`（Python + Vitest + tsc）全绿。
- 抽帧检查 1992→1993 换位中段（如 `raceFrame = yearIndex*45 + 15`）行间无跳变、无溢出，
  且静止帧（p≥0.6）与目标年快照一致。

## 留给实现者

- z-index 具体取值与 DOM 排序细节（只要保证上升行在上层）。
- ROW_H / GAP / PITCH 常量抽取方式。
- 1990 年（`prev === curr`）是否短路（非必需，纯函数结果已正确）。
