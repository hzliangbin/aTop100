# A股成交额 TOP100 · 竖屏数据视频

把「A股成交额前 100」CSV（Wind 导出或新浪行情抓取）转成一条 31 秒、1080×1920 的纯数据视频：

**首帧结论（今日第 1＋今日看点）→ 第 1–10 名（Top 前置）→ 第 11–100 名快闪 → 互动结尾卡**

> P0 优化版（2026-12-21）：去掉 3 秒静态标题卡，Top10 从 48 秒前移到第 1.5 秒开始登场；
> 时长 60s → 31s；自动对比上一交易日生成「榜首换人 / 新进 N 只 / 最大跃升」等看点并放进首帧；
> 同时输出标题候选、固定标签、置顶评论、封面 PNG 与发布台账（`out/top100_kit_YYYYMMDD.md`）。

## 环境

- Node.js 20+ 与 npm
- Python 3.11+
- ffmpeg（Remotion 渲染需要）
- 中文字体（macOS 使用 PingFang SC；Linux 需安装中文字体）

## 安装

```bash
npm install
python3 -m pip install -r requirements.txt
# 或
make install
```

## 一条命令出片

```bash
make video CSV=data/wind_a_top100_amount_20261204.csv
```

输出：`out/a_share_top100_20261204.mp4`（文件名自动取 CSV 的 `交易日期`）。

只生成渲染输入 JSON：

```bash
make data CSV=data/wind_a_top100_amount_20261204.csv
```

同一仓库还包含第二个组合 `ProvinceRace`：1990–2026 各省 A 股上市公司数量
racing bar + 31 省方格地图，75 秒竖屏。数据按季度快照（1990Q4–2026Q4，共 145 个），
帧间线性插值，名次换位是单格滑动；时间轴非匀速（变化多的年份帧数多）。

```bash
# 只生成 src/data/province_race.json
make province-data PROVINCE_CSV=data/wind_all_a_shares_20261213.csv AS_OF=2026-12-13

# 生成 JSON + 渲染
make province-video PROVINCE_CSV=data/wind_all_a_shares_20261213.csv AS_OF=2026-12-13
```

输出：`out/province_race_YYYYMMDD.mp4`（日期取 `AS_OF`）。

- 输入是 Wind 全 A 股主表（含已退市）：
  `data/wind_all_a_shares_20261213.csv`，字段
  `证券代码, 证券简称, 上市日期, 退市日期, 注册地省份`。
- 该 CSV 已随仓库提交；如换用新的 Wind 导出，可通过 `PROVINCE_CSV=...` 指定。
- 两个组合共用一个 Remotion entry，因此任何 `npx remotion ...`（studio/still/render）
  都需要 `src/data/top100.json` 和 `src/data/province_race.json` 同时存在。
  `make render`、`make province-render`、`make test` 通过 `make json` 先构建两份；
  直接跑 `npx remotion` 前请先 `make json`。

## bar_chart_race 版本（实验）

同一份省份数据也可以用 Python 库 [bar_chart_race](https://www.dexplo.org/bar_chart_race/) 渲染，
作为现有 Remotion 竖屏成片的对照版本（独立管线，不影响上面的组合）：

```bash
make bcr-install    # 创建 .venv-bcr，安装 bar_chart_race（固定 GitHub commit）、pandas 2.x、matplotlib
make bcr-province   # 默认 Top 12；全部 31 省：make bcr-province BCR_ARGS="--top-n 0"
```

输出：`out/province_race_bcr_20261213.mp4`（1080×1920、30fps、约 86s、含 BGM；第 10/20 名后各有虚线分隔，31 省各用区分度高的独立色，底部年份右侧按年份显示 16 条 A 股上市里程碑事件文案，全部内容避开抖音安全区：顶部 168 / 右侧 208 / 底部 240 / 左侧 96）。
也可直接调用：`.venv-bcr/bin/python -m scripts.bcr_province --help`。

版式：浅色三段式（居中标题与来源副标题、白底无网格 31 省横条、底部超大年份与全国总数），
第 10/20 名后有虚线分隔。局限（与 Remotion 版的差异）：没有深色主题、方格地图、intro/outro 和事件文案；
时间轴匀速（145 季度 × 0.6s），不做非匀速加权；换位是库自带的线性插值。

## 数据来源

两种方式产出的 CSV 字段完全一致：

1. **Wind 手工导出**：放到 `data/` 下，例如 `data/wind_a_top100_amount_20261204.csv`。
2. **新浪行情抓取**（无需 Wind）：

   ```bash
   make fetch
   # 输出 data/sina_a_top100_amount_YYYYMMDD.csv
   make video CSV=data/sina_a_top100_amount_YYYYMMDD.csv
   ```

   `make fetch-verified` 会额外逐只股票核对收盘价和成交量，但会发起约 100 次请求，较慢。
   新浪接口是非官方接口，可能限流或变动；请仅用于个人分析，并在发布前自行核对数据。

## 历年 A 股市值 TOP20（1991–2026）

用 BaoStock 不复权月 K × 东方财富 F10 股本变动，计算每年最后一个交易日的
A 股总市值前 20 名（样本为 `data/wind_all_a_shares_20261213.csv` 的全部 A 股，含已退市）：

```bash
python3 -m scripts.fetch_market_cap_history --workers 8   # 需要能 import baostock
python3 -m scripts.fetch_market_cap_history --skip-fetch  # 只用缓存重建输出
```

输出：

- `data/a_share_top20_market_cap_1991_2026.csv`：36 年共 713 行（1991 年 A 股仅 13 只全部列出，其余年份每年 20 只），字段
  `年份,排名,证券代码,证券简称,年末交易日,年末收盘价(元),总股本(亿股),总市值(亿元),上市日期,数据来源`
- `docs/a-share-top20-market-cap-1991-2026.md`：口径说明、2018 年起与东方财富
  估值快照的逐年校验、历年榜首与逐年榜单

口径：总市值 = 年末最后一个交易日不复权收盘价 × 当日总股本；停牌股沿用停牌前
最后一个收盘价。1991–2025 年按上式逐只计算；2026 年取东方财富「估值分析」最新
交易日（2026-12-18）全市场总市值快照（BaoStock 月 K 不含当月）。数据缓存在
`data/cache/market_cap/`（Git 忽略），中断重跑会续传。

## A 股市值 TOP20 月度排位赛（MarketCapRace）

用同一份月线缓存生成 1991-01 至 2026-12 的月度市值 TOP20 排名动画（Remotion 竖屏，
1080×1920、30fps、约 121 秒）：每月末按总市值排序，最多 20 家公司横条（名次＋简称＋
市值），名次/条宽/数值在月间平滑过渡，年度事件文案、片头片尾与 BGM。

```bash
make market-cap-data    # 月线缓存 -> src/data/market_cap_race.json
make market-cap-video   # 构建 JSON + 渲染 -> out/market_cap_race_YYYYMMDD.mp4
```

- 期数 432：1991-01-31 … 2026-11-30 月末 + 2026-12-18 估值快照；200 家公司曾进 TOP20，
  1991-01 只有 10 家上市公司，1992-03 起每月 20 家。
- 输入是 `data/cache/market_cap/`（先运行 `python3 -m scripts.fetch_market_cap_history`）；
  `make json`（因此 `make video` / `make test`）现在也会构建 `src/data/market_cap_race.json`。
- 输出：`out/market_cap_race_20261218.mp4`（日期取数据 asOf）。

bar_chart_race 版（深色高对比抖音向样式，`bar_chart_race` 库渲染）：

```bash
make bcr-market-cap    # = .venv-bcr/bin/python -m scripts.bcr_market_cap
```

- 输出 `out/market_cap_race_bcr_20261218.mp4`：1080×1920、30fps，**从 2015 年 1 月榜单开始**
  （`START_DATE = "2015-01-01"`，144 期），每月 1 秒（`PERIOD_LENGTH_MS = 1000`），
  末帧定格 4 秒（`END_HOLD_SECONDS = 4`）→ 约 2 分 27 秒。
- 每帧标题「A股市值 TOP20 · 十年风云」；20 根公司横条（按当月总市值）、第 10 名后虚线；
  文案**每半年更新一次**（2015H1 … 2026H2 共 24 条，结合半年榜单变化与当年重大事件）；
  BGM 用 ffmpeg 循环播放（`sky_high.mp3` 236s）并在结尾淡出。
- 深色高对比配色（适配手机/抖音）：底 `#0B0E14`、高饱和亮色条、白色粗体字、
  天蓝 `#7CC4FF` 解析文案、金色 `#F5C451` 合计；字号加大（公司名 18pt / 数值 14pt /
  日期 38pt / 标题 22pt）；文案行与榜单保持 ~50px 间距。
- 同名公司（600637/600832 都为「东方明珠」）在刻度上标注为 `东方明珠` /
  `东方明珠(退市)`；当月不在榜的公司按缺失值处理（不画 0 值条）。

## 各省新能源汽车渗透率 TOP31（NevRanking）

用 `data/province_nev_penetration_2026_1_9_31province.csv`（2026 年 1–9 月 31 省
新能源汽车渗透率，车主之家 16888 交强险上牌口径）做「从低到高」排名揭晓视频：
1080×1920、30fps、23 秒（690 帧）。标题卡 → 第 21–31 名 / 11–20 名 / 1–10 名三页
（每页自下而上逐行揭晓，最后一页 Top 10 放慢，前三名金色高亮）→ 数据来源片尾；
深色高对比配色，BGM 为 `sky_high.mp3`。

```bash
make nev-data    # CSV -> src/data/nev_ranking.json
make nev-video   # 构建 JSON + 渲染 -> out/province_nev_ranking_YYYYMMDD.mp4
```

- 每行显示：排名、省份、渗透率（含横条，第 1 名 = 100%）、新能源上牌量 / 总上牌量（万辆）。
- 数据口径：渗透率 = 新能源上牌量 ÷ 全部上牌量；完整 31 省方法与校验见
  `docs/province-nev-penetration-2026-1-9.md`。

## 各省新能源汽车渗透率逐条揭晓（NevReveal）

同一份 31 省数据（2026 年 1–9 月，交强险口径）的另一种版式：从第 31 名到第 1 名
逐条揭晓，榜单窗口最多 12 行（新出现的省份在顶部，旧行向下移一格、超出后滚出），
新出现时省份字号放大约 1.68 倍、金色高亮，随后缩回；底部有进度条和「下一位：第 N 名」。
1080×1920、30fps、1009 帧（33.6 秒）。标题卡与片尾复用 NevRanking 组件，BGM 同为
`sky_high.mp3`。

```bash
make nev-reveal-video                              # -> out/province_nev_reveal_YYYYMMDD.mp4
make nev-reveal-video NEV_AS_OF=2026-12-23         # 指定输出日期
```

## 输入 CSV

字段（Wind 导出与新浪抓取保持一致）：

```text
排名, Wind代码, 证券简称, 成交额(亿元), 成交量(股), 换手率(%), 涨跌幅(%), 收盘价(元), 交易日期, 数据来源
```

- 必须恰好 100 行，排名恰为 1–100，不重不漏；否则 `scripts/build_data.py` 会报错。
- `data/` 下可按日期存放多份 CSV。

## BGM

`public/sky_high.mp3` 是固定 BGM：**Elektronomia - Sky High [NCS Release]**，NCS 官方 320 kbps MP3。

- 流水线只检查文件存在，**不会重复下载**。
- 该文件因 NCS 的再分发限制未提交到 Git；请保留在本地 `public/` 下。
- 换机器时，从 NCS 官方页面获取同一文件放到 `public/sky_high.mp3`。
- 发布时必须在文案中署名：

  ```text
  Music: Elektronomia - Sky High [NCS Release] · Music provided by NoCopyrightSounds · https://ncs.io/skyhigh
  ```

- 成片片尾也已包含同样署名。

## 流程

1. `scripts/build_data.py`：CSV → `src/data/top100.json`（页面按 1–10、11–20 … 91–100 展示顺序；
   自动找上一交易日 CSV 计算 `changes` / `focus`，并生成 `publish` 标题、标签、置顶评论）。
2. `src/Top100Video.tsx`：Remotion 组合；`Top100Hook` 首帧结论（0–1.5s）→ `RankPage` 第 1–10 名（8s）→
   11–100 名 9 页快闪（约 18.6s）→ `Outro` 互动结尾卡（3s）；总 933 帧 ≈ 31.1s。
3. `scripts/pipeline.py`：串联 JSON 构建、`npx remotion render`、封面 `Top100Cover`（`npx remotion still`）
   与发布包 `out/top100_kit_YYYYMMDD.md`。
4. 输出：`out/a_share_top100_YYYYMMDD.mp4`、`out/top100_cover_YYYYMMDD.png`、`out/top100_kit_YYYYMMDD.md`。

## 常用命令

```bash
make fetch           # 新浪抓取最新交易日数据（可选）
make json            # 构建两份渲染输入 JSON
make video CSV=...   # 构建 JSON + 渲染 Top100
make data CSV=...    # 只构建 Top100 JSON
make province-video PROVINCE_CSV=... AS_OF=...  # 省份排位赛
make province-data PROVINCE_CSV=... AS_OF=...   # 只构建省份 JSON
python3 -m scripts.fetch_market_cap_history     # 历年 A 股市值 TOP20（需 baostock）
make market-cap-video  # 月线市值 TOP20 排名动画 -> out/market_cap_race_*.mp4
make nev-video       # 各省新能源汽车渗透率 TOP31 从低到高排名 -> out/province_nev_ranking_*.mp4
make bcr-market-cap  # 同片 bar_chart_race 版（每月 1 秒）
make test            # Python 测试 + Vitest + TypeScript 类型检查
make clean           # 删除 out/
```

## 测试

```bash
make test
```

覆盖：CSV 解析与校验（BOM、100 行、排名完整）、分页顺序、条宽比例、时间轴、逐行显示顺序、pipeline 输出命名、新浪抓取的字段映射与排序校验。

## 项目结构

```text
data/                       # 输入 CSV（Wind 导出 / 新浪抓取）
scripts/
  fetch_sina.py             # 可选：抓取最新交易日的成交额榜
  fetch_market_cap_history.py  # 历年 A 股市值 TOP20（BaoStock 月 K × 东方财富 F10 股本）
  build_market_cap_race_data.py  # 月线市值矩阵 -> src/data/market_cap_race.json
  market_cap_race_pipeline.py    # MarketCapRace JSON -> MP4
  bcr_market_cap.py              # MarketCapRace 的 bar_chart_race 版（每月 1 秒）
  build_data.py             # Top100 CSV -> JSON
  build_province_data.py    # 全 A 股主表 -> 逐年省份计数 JSON
  pipeline.py               # Top100 JSON -> MP4
  province_pipeline.py      # 省份 JSON -> MP4
  make_bgm.py               # 可选：离线合成 BGM（默认不使用）
src/
  components/               # 标题卡、榜单页、片尾、排位赛组件
  province/                 # 时间轴、排名、柱条、方格地图纯函数
  data/top100.json          # Top100 渲染输入（每次构建生成，Git 忽略）
  data/province_race.json   # 省份排位赛渲染输入（Git 忽略）
  Top100Video.tsx           # Remotion 组合
  ProvinceRace.tsx          # Remotion 组合
tests/
out/                        # 渲染产物（Git 忽略）
public/sky_high.mp3         # 固定 BGM（Git 忽略）
Makefile
```

## 数据与音频许可

- Wind 数据的使用与再分发受 Wind 授权约束；公开发布前请确认授权。
- BGM 来自 NoCopyrightSounds；视频使用需署名，音频文件本身不得单独再分发。
