import {
  AbsoluteFill,
  Easing,
  interpolate,
  useCurrentFrame,
} from "remotion";
import { MONO_FONT, theme } from "../theme";
import { PAGE_OVERLAP } from "../timeline";
import type { Top100Data } from "../types";

export const Outro = ({ data }: { data: Top100Data }) => {
  const frame = useCurrentFrame();
  const rollIn = interpolate(frame, [0, PAGE_OVERLAP], [0, 1], {
    easing: Easing.inOut(Easing.cubic),
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });

  return (
    <AbsoluteFill
      style={{
        justifyContent: "center",
        alignItems: "center",
        transform: `translateY(${(1 - rollIn) * 1920}px)`,
        color: theme.text,
        background:
          "radial-gradient(circle at 50% 45%, #1A2333 0%, #0B0E14 60%)",
      }}
    >
      <div style={{ fontSize: 32, color: theme.muted, letterSpacing: 4 }}>
        数据来源
      </div>
      <div
        style={{
          marginTop: 20,
          fontFamily: MONO_FONT,
          fontSize: 52,
          fontWeight: 700,
        }}
      >
        {data.source} · {data.date}
      </div>
      <div
        style={{
          marginTop: 18,
          fontSize: 30,
          color: theme.muted,
          letterSpacing: 2,
        }}
      >
        仅作数据展示
      </div>
      <div
        style={{
          marginTop: 28,
          fontSize: 20,
          color: theme.muted,
          letterSpacing: 1,
        }}
      >
        Music: Elektronomia - Sky High [NCS Release]
      </div>
      <div
        style={{
          marginTop: 6,
          fontSize: 18,
          color: theme.muted,
          letterSpacing: 1,
        }}
      >
        Music provided by NoCopyrightSounds · ncs.io/skyhigh
      </div>
    </AbsoluteFill>
  );
};
