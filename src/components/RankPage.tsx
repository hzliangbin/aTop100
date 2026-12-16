import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
} from "remotion";
import {
  barWidthPct,
  changeColor,
  formatAmount,
  formatChange,
  rowRevealIndex,
} from "../format";
import { MONO_FONT, SAFE, theme } from "../theme";
import type { Page } from "../types";
import { PAGE_OVERLAP } from "../timeline";

const COLUMNS = "100px 260px 200px 1fr";

export const RankPage = ({
  page,
  date,
  globalMaxAmount,
  pageFrames,
  slowReveal,
}: {
  page: Page;
  date: string;
  globalMaxAmount: number;
  pageFrames: number;
  slowReveal: boolean;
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
        <div style={{ paddingLeft: 16 }}>涨跌幅</div>
        <div style={{ paddingLeft: 24 }}>成交额(亿元)</div>
      </div>

      <div style={{ flex: 1, display: "flex", flexDirection: "column" }}>
        {page.stocks.map((stock, index) => {
          const revealIndex = rowRevealIndex(index, page.stocks.length);
          const revealFrames = slowReveal ? 30 : 18;
          const staggerFrames = slowReveal ? 5 : 3;
          const revealStart = 14 + revealIndex * staggerFrames;
          const reveal = interpolate(
            frame,
            [revealStart, revealStart + revealFrames],
            [0, 1],
            {
              easing: Easing.out(Easing.cubic),
              extrapolateLeft: "clamp",
              extrapolateRight: "clamp",
            },
          );
          const barPct = barWidthPct(stock.amount, globalMaxAmount);

          return (
            <div
              key={stock.rank}
              style={{
                display: "grid",
                gridTemplateColumns: COLUMNS,
                flex: 1,
                minHeight: 0,
                alignItems: "center",
                borderBottom: `1px solid ${theme.divider}`,
                transform: `translateX(${(1 - reveal) * -80}px)`,
                clipPath: `inset(0 ${(1 - reveal) * 100}% 0 0)`,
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

              <div
                style={{
                  fontFamily: MONO_FONT,
                  fontSize: 40,
                  fontWeight: 700,
                  paddingLeft: 16,
                  fontVariantNumeric: "tabular-nums",
                  color: changeColor(stock.changePct),
                }}
              >
                {formatChange(stock.changePct)}
              </div>

              <div style={{ paddingLeft: 24, paddingRight: 20 }}>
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
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};
