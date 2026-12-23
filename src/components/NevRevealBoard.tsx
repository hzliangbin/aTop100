import {
  AbsoluteFill,
  Easing,
  interpolate,
  interpolateColors,
  useCurrentFrame,
} from "remotion";
import { barWidthPct } from "../format";
import { MONO_FONT, SAFE, theme } from "../theme";
import {
  PAGE_OVERLAP,
  ROW_HEIGHT,
  VISIBLE_ROWS,
  revealStateAt,
} from "../nev/revealTimeline";
import { revealRowsAt, type RevealRow } from "../nev/revealRows";
import type { NevRankingData } from "../nev/types";

export const REVEAL_COLUMNS = "80px 226px 1fr 190px";

const BLUE_BAR = "linear-gradient(90deg, #2F81F7 0%, #6AB0FF 100%)";
const GOLD_BAR = "linear-gradient(90deg, #E8B33C 0%, #FFD97A 100%)";

const scaleAt = (factor: number, boost: number): number =>
  Number((1 + factor * boost).toFixed(3));

export const NevRevealRows = ({
  rows,
  maxRate,
}: {
  rows: RevealRow[];
  maxRate: number;
}) => (
  <div
    style={{
      position: "relative",
      height: VISIBLE_ROWS * ROW_HEIGHT,
      overflow: "hidden",
    }}
  >
    {rows.map((row) => {
      const isTop3 = row.rank <= 3;
      const boost = row.boost;
      const cover = Math.min(1, boost * 2);
      const hidden = Number((1 - cover).toFixed(3));
      const rankColor = interpolateColors(boost, [0, 1], [
        isTop3 ? theme.gold : theme.muted,
        theme.gold,
      ]);
      const provinceColor = interpolateColors(boost, [0, 1], [
        theme.text,
        theme.gold,
      ]);
      const rateColor = interpolateColors(boost, [0, 1], [
        isTop3 ? theme.gold : theme.text,
        theme.gold,
      ]);
      return (
        <div
          key={row.rank}
          style={{
            position: "absolute",
            left: 0,
            right: 0,
            top: 0,
            height: ROW_HEIGHT,
            display: "grid",
            gridTemplateColumns: REVEAL_COLUMNS,
            alignItems: "center",
            borderBottom: `1px solid ${theme.divider}`,
            transform: `translateY(${row.position * ROW_HEIGHT + (1 - row.appear) * -14}px)`,
            opacity: row.appear,
            zIndex: row.zIndex,
            backgroundColor: `rgba(11, 14, 20, ${cover})`,
            backgroundImage: `linear-gradient(90deg, rgba(245,196,81,${(0.18 * boost).toFixed(3)}) 0%, rgba(245,196,81,${(0.04 * boost).toFixed(3)}) 70%, rgba(245,196,81,0) 100%)`,
          }}
        >
          <div
            style={{
              fontFamily: MONO_FONT,
              fontSize: 40,
              fontWeight: isTop3 ? 700 : 500,
              color: rankColor,
              fontVariantNumeric: "tabular-nums",
              transform: `scale(${scaleAt(0.4, boost)})`,
              transformOrigin: "left center",
            }}
          >
            {row.rank}
          </div>

          <div
            style={{
              fontSize: 44,
              fontWeight: 600,
              color: provinceColor,
              whiteSpace: "nowrap",
              transform: `scale(${scaleAt(0.68, boost)})`,
              transformOrigin: "left center",
            }}
          >
            {row.province}
          </div>

          <div style={{ paddingRight: 22 }}>
            <div
              style={{
                fontFamily: MONO_FONT,
                fontSize: 44,
                fontWeight: 700,
                color: rateColor,
                fontVariantNumeric: "tabular-nums",
                transform: `scale(${scaleAt(0.45, boost)})`,
                transformOrigin: "left center",
              }}
            >
              {row.rate.toFixed(1)}%
            </div>
            <div
              style={{
                marginTop: 8,
                height: 10,
                borderRadius: 5,
                background: "#1B2436",
                overflow: "hidden",
                opacity: hidden,
              }}
            >
              <div
                style={{
                  width: `${barWidthPct(row.rate, maxRate)}%`,
                  height: "100%",
                  borderRadius: 5,
                  background: isTop3 ? GOLD_BAR : BLUE_BAR,
                  boxShadow: isTop3
                    ? "0 0 12px rgba(245,196,81,0.45)"
                    : "0 0 12px rgba(47,129,247,0.5)",
                }}
              />
            </div>
          </div>

          <div style={{ paddingLeft: 24, opacity: hidden }}>
            <div
              style={{
                fontFamily: MONO_FONT,
                fontSize: 28,
                fontWeight: 600,
                color: theme.text,
                fontVariantNumeric: "tabular-nums",
                whiteSpace: "nowrap",
              }}
            >
              {row.nevWan.toFixed(1)} 万辆
            </div>
            <div
              style={{
                marginTop: 4,
                fontSize: 18,
                color: theme.muted,
                whiteSpace: "nowrap",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              总上牌 {row.totalWan.toFixed(1)} 万辆
            </div>
          </div>
        </div>
      );
    })}
  </div>
);

export const NevRevealBoard = ({
  data,
  pageFrames,
}: {
  data: NevRankingData;
  pageFrames: number;
}) => {
  const frame = useCurrentFrame();
  const rollIn = interpolate(frame, [0, PAGE_OVERLAP], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rollOut = interpolate(
    frame,
    [pageFrames, pageFrames + PAGE_OVERLAP],
    [0, 1],
    {
      easing: Easing.inOut(Easing.cubic),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  const time = frame - PAGE_OVERLAP;
  const state = revealStateAt(time, data.count);
  const rows = revealRowsAt(time, data.provinces, data.count);
  const maxRate = Math.max(...data.provinces.map((item) => item.rate));
  const revealed = state ? data.count - state.rank + 1 : 0;
  const footerText = !state
    ? `即将揭晓：第 ${data.count} 名`
    : revealed < data.count
      ? `下一位：第 ${state.rank - 1} 名`
      : `已全部揭晓 · 全国合计渗透率 ${data.stats.nationalRate.toFixed(1)}%`;

  return (
    <AbsoluteFill
      style={{
        display: "flex",
        flexDirection: "column",
        padding: `${SAFE.top}px ${SAFE.right}px ${SAFE.bottom}px ${SAFE.left}px`,
        transform: `translateY(${(1 - rollIn) * 1920 - rollOut * 1920}px)`,
      }}
    >
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "baseline",
        }}
      >
        <div style={{ fontSize: 26, color: theme.muted, letterSpacing: 2 }}>
          {data.period} · {data.count} 个省级行政区
        </div>
        <div
          style={{
            fontFamily: MONO_FONT,
            fontSize: 26,
            color: theme.muted,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          已揭晓 {revealed} / {data.count}
        </div>
      </div>

      <div
        style={{
          marginTop: 10,
          fontSize: 46,
          fontWeight: 700,
          color: theme.text,
        }}
      >
        新能源汽车渗透率排行榜
      </div>

      <div
        style={{
          marginTop: 14,
          height: 1,
          background: theme.divider,
        }}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: REVEAL_COLUMNS,
          padding: "12px 0 10px",
          fontSize: 22,
          color: theme.muted,
          borderBottom: `1px solid ${theme.divider}`,
        }}
      >
        <div>排名</div>
        <div>省份</div>
        <div>渗透率</div>
        <div style={{ paddingLeft: 24 }}>新能源上牌量</div>
      </div>

      <NevRevealRows rows={rows} maxRate={maxRate} />

      <div style={{ marginTop: "auto" }}>
        <div
          style={{
            height: 6,
            borderRadius: 3,
            backgroundColor: "#1B2436",
            overflow: "hidden",
          }}
        >
          <div
            style={{
              width: `${(revealed / data.count) * 100}%`,
              height: "100%",
              borderRadius: 3,
              background: GOLD_BAR,
            }}
          />
        </div>
        <div
          style={{
            marginTop: 10,
            display: "flex",
            justifyContent: "space-between",
            alignItems: "baseline",
          }}
        >
          <div style={{ fontSize: 24, color: theme.muted, letterSpacing: 1 }}>
            {footerText}
          </div>
          <div
            style={{
              fontFamily: MONO_FONT,
              fontSize: 24,
              color: theme.muted,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {revealed} / {data.count}
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
