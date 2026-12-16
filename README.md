# A股成交额 TOP100 · 竖屏数据视频

把「A股成交额前 100」CSV（Wind 导出或新浪行情抓取）转成一条 60 秒、1080×1920 的纯数据视频：

**标题卡 → 第 91–100 名逐页倒数到第 1–10 名 → 数据来源片尾**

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
racing bar + 31 省方格地图，60 秒竖屏。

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

1. `scripts/build_data.py`：CSV → `src/data/top100.json`（10 页 × 10 只，91–100 在前，1–10 在后）。
2. `src/Top100Video.tsx`：Remotion 组合；纵向翻页；每行从左往右推出；第 11–20、1–10 页放慢。
3. `scripts/pipeline.py`：串联 JSON 构建与 `npx remotion render`。
4. 输出：`out/a_share_top100_YYYYMMDD.mp4`。

## 常用命令

```bash
make fetch           # 新浪抓取最新交易日数据（可选）
make json            # 构建两份渲染输入 JSON
make video CSV=...   # 构建 JSON + 渲染 Top100
make data CSV=...    # 只构建 Top100 JSON
make province-video PROVINCE_CSV=... AS_OF=...  # 省份排位赛
make province-data PROVINCE_CSV=... AS_OF=...   # 只构建省份 JSON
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
