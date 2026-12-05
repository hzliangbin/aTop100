import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import {
  barWidthPct,
  changeColor,
  formatAmount,
  formatChange,
} from "../format";
import { MONO_FONT, theme } from "../theme";
import type { Page } from "../types";
import { PAGE_FRAMES, PAGE_OVERLAP } from "../timeline";

const COLUMNS = "110px 300px 1fr 190px";

export const RankPage = ({
  page,
  date,
  globalMaxAmount,
}: {
  page: Page;
  date: string;
  globalMaxAmount: number;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();

  const rollIn = interpolate(frame, [0, PAGE_OVERLAP], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const rollOut = interpolate(
    frame,
    [PAGE_FRAMES, PAGE_FRAMES + PAGE_OVERLAP],
    [0, 1],
    {
      easing: Easing.inOut(Easing.cubic),
      extrapolateLeft: "clamp",
      extrapolateRight: "clamp",
    },
  );

  return (
    <AbsoluteFill
      style={{
        padding: "110px 72px",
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
        <div style={{ fontSize: 28, color: theme.muted, letterSpacing: 2 }}>
          {date} · A股成交额 TOP100
        </div>
        <div
          style={{
            fontFamily: MONO_FONT,
            fontSize: 26,
            color: theme.muted,
            fontVariantNumeric: "tabular-nums",
          }}
        >
          {page.rangeLabel} / 100
        </div>
      </div>

      <div
        style={{
          marginTop: 14,
          fontSize: 56,
          fontWeight: 700,
          color: theme.text,
        }}
      >
        第 {page.rangeLabel} 名
      </div>

      <div
        style={{
          marginTop: 18,
          height: 1,
          background: theme.divider,
        }}
      />

      <div
        style={{
          display: "grid",
          gridTemplateColumns: COLUMNS,
          padding: "18px 0",
          fontSize: 26,
          color: theme.muted,
          borderBottom: `1px solid ${theme.divider}`,
        }}
      >
        <div>排名</div>
        <div>简称</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
          <div>成交额(亿元)</div>
          <div style={{ fontSize: 18, color: theme.muted, opacity: 0.85 }}>
            横条：第1名 = 100%
          </div>
        </div>
        <div style={{ textAlign: "right" }}>涨跌幅</div>
      </div>

      {page.stocks.map((stock, index) => {
        const appear = spring({
          fps,
          frame: Math.max(0, frame - 14 - index * 3),
          config: { damping: 200, mass: 0.6 },
        });
        const barPct = barWidthPct(stock.amount, globalMaxAmount);

        return (
          <div
            key={stock.rank}
            style={{
              display: "grid",
              gridTemplateColumns: COLUMNS,
              height: 120,
              alignItems: "center",
              borderBottom: `1px solid ${theme.divider}`,
              opacity: appear,
              transform: `translateY(${(1 - appear) * 30}px)`,
            }}
          >
            <div
              style={{
                fontFamily: MONO_FONT,
                fontSize: 40,
                fontWeight: stock.rank <= 3 ? 700 : 500,
                color: stock.rank <= 3 ? theme.gold : theme.muted,
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {stock.rank}
            </div>

            <div
              style={{
                fontSize: 42,
                fontWeight: 600,
                color: theme.text,
                whiteSpace: "nowrap",
                overflow: "hidden",
                textOverflow: "ellipsis",
                paddingRight: 12,
              }}
            >
              {stock.name}
            </div>

            <div style={{ paddingRight: 40 }}>
              <div
                style={{
                  fontFamily: MONO_FONT,
                  fontSize: 38,
                  color: theme.text,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {formatAmount(stock.amount)}
              </div>
              <div
                style={{
                  marginTop: 10,
                  height: 12,
                  borderRadius: 6,
                  background: "#1B2436",
                  backgroundImage:
                    "linear-gradient(90deg, rgba(255,255,255,0.10) 1px, transparent 1px)",
                  backgroundSize: "25% 100%",
                  overflow: "hidden",
                }}
              >
                <div
                  style={{
                    width: `${barPct}%`,
                    height: "100%",
                    borderRadius: 6,
                    background:
                      "linear-gradient(90deg, #2F81F7 0%, #6AB0FF 100%)",
                    boxShadow: "0 0 12px rgba(47,129,247,0.5)",
                  }}
                />
              </div>
            </div>

            <div
              style={{
                fontFamily: MONO_FONT,
                fontSize: 40,
                fontWeight: 700,
                textAlign: "right",
                fontVariantNumeric: "tabular-nums",
                color: changeColor(stock.changePct),
              }}
            >
              {formatChange(stock.changePct)}
            </div>
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
