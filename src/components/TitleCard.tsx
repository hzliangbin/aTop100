import type { ReactNode } from "react";
import {
  AbsoluteFill,
  Easing,
  interpolate,
  spring,
  useCurrentFrame,
  useVideoConfig,
} from "remotion";
import { formatAmount } from "../format";
import { MONO_FONT, theme } from "../theme";
import { INTRO_FRAMES, PAGE_OVERLAP } from "../timeline";
import type { Top100Data } from "../types";

const Stat = ({
  label,
  value,
  delay,
}: {
  label: string;
  value: ReactNode;
  delay: number;
}) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const appear = spring({
    fps,
    frame: Math.max(0, frame - delay),
    config: { damping: 200 },
  });

  return (
    <div
      style={{
        flex: 1,
        opacity: appear,
        transform: `translateY(${(1 - appear) * 24}px)`,
        background: theme.panel,
        borderRadius: 20,
        padding: "28px 30px",
        display: "flex",
        flexDirection: "column",
        gap: 12,
      }}
    >
      <div style={{ fontSize: 22, color: theme.muted, letterSpacing: 2 }}>
        {label}
      </div>
      <div
        style={{
          fontFamily: MONO_FONT,
          fontSize: 36,
          fontWeight: 700,
          color: theme.text,
          fontVariantNumeric: "tabular-nums",
          whiteSpace: "nowrap",
        }}
      >
        {value}
      </div>
    </div>
  );
};

export const TitleCard = ({ data }: { data: Top100Data }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const title = spring({
    fps,
    frame: Math.max(0, frame - 4),
    config: { damping: 200 },
  });
  const rollOut = interpolate(
    frame,
    [INTRO_FRAMES - PAGE_OVERLAP, INTRO_FRAMES],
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
        color: theme.text,
        justifyContent: "center",
        alignItems: "center",
        padding: "0 72px",
        transform: `translateY(${-rollOut * 1920}px)`,
        background:
          "radial-gradient(circle at 50% 30%, #1A2333 0%, #0B0E14 60%)",
      }}
    >
      <div
        style={{
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
        }}
      >
        <div
          style={{
            fontSize: 30,
            letterSpacing: 2,
            color: theme.muted,
            opacity: title,
            transform: `translateY(${(1 - title) * 24}px)`,
          }}
        >
          {data.date} · A股成交额 TOP100
        </div>

        <div
          style={{
            marginTop: 36,
            textAlign: "center",
            opacity: title,
            transform: `translateY(${(1 - title) * 24}px)`,
          }}
        >
          <div
            style={{
              fontSize: 88,
              fontWeight: 700,
              lineHeight: 1.05,
              letterSpacing: 4,
            }}
          >
            A股成交额
          </div>
          <div
            style={{
              fontFamily: MONO_FONT,
              fontSize: 132,
              fontWeight: 800,
              lineHeight: 1,
              letterSpacing: 2,
              color: theme.gold,
            }}
          >
            TOP 100
          </div>
        </div>

        <div
          style={{
            marginTop: 18,
            width: 160,
            height: 4,
            borderRadius: 2,
            background: theme.gold,
            opacity: title,
          }}
        />

        <div
          style={{
            display: "flex",
            gap: 20,
            width: "100%",
            marginTop: 80,
          }}
        >
          <Stat
            label="合计成交额"
            value={`${formatAmount(data.totalAmount)} 亿元`}
            delay={16}
          />
          <Stat
            label="上涨 / 下跌"
            value={
              <>
                <span style={{ color: theme.up }}>{data.upCount}</span>
                <span style={{ color: theme.muted }}> / </span>
                <span style={{ color: theme.down }}>{data.downCount}</span>
              </>
            }
            delay={22}
          />
          <Stat
            label="Top10 占比"
            value={`${data.top10Share.toFixed(1)}%`}
            delay={28}
          />
        </div>
      </div>
    </AbsoluteFill>
  );
};
