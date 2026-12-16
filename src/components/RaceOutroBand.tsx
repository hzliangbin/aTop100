import { interpolate, useCurrentFrame } from "remotion";
import type { ProvinceYear } from "../province/types";
import { MONO_FONT, SAFE, theme } from "../theme";

export const RaceOutroBand = ({
  year,
  asOf,
}: {
  year: ProvinceYear;
  asOf: string;
}) => {
  const frame = useCurrentFrame();
  const opacity = interpolate(frame, [0, 60], [0, 1], {
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return (
    <div
      style={{
        position: "absolute",
        left: SAFE.left,
        right: SAFE.right,
        bottom: SAFE.bottom,
        opacity,
        backgroundColor: theme.panel,
        border: `1px solid ${theme.divider}`,
        borderRadius: 14,
        padding: "12px 24px",
      }}
    >
      <div style={{ fontSize: 26, fontWeight: 600, color: theme.text }}>
        截至 {asOf} · 全国 {year.total} 家
      </div>
      <div
        style={{
          marginTop: 6,
          fontFamily: MONO_FONT,
          fontSize: 26,
          color: theme.gold,
        }}
      >
        广东 {year.counts["广东"]} · 浙江 {year.counts["浙江"]} · 江苏{" "}
        {year.counts["江苏"]}
      </div>
      <div style={{ marginTop: 10, fontSize: 14, color: theme.muted }}>
        数据来源：Wind
      </div>
      <div
        style={{
          marginTop: 2,
          fontSize: 14,
          lineHeight: 1.5,
          color: theme.muted,
        }}
      >
        Music: Elektronomia - Sky High [NCS Release] · Music provided by
        NoCopyrightSounds · ncs.io/skyhigh
      </div>
    </div>
  );
};
