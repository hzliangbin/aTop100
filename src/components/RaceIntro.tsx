import { AbsoluteFill } from "remotion";
import { MONO_FONT, theme } from "../theme";

export const RaceIntro = ({ total }: { total: number }) => (
  <AbsoluteFill
    style={{
      alignItems: "center",
      justifyContent: "center",
      textAlign: "center",
      padding: "0 80px",
    }}
  >
    <div style={{ fontSize: 38, color: theme.muted, letterSpacing: 6 }}>
      1990–2026
    </div>
    <div
      style={{
        marginTop: 28,
        fontSize: 82,
        fontWeight: 800,
        color: theme.text,
        lineHeight: 1.2,
      }}
    >
      A股上市公司数量
    </div>
    <div
      style={{
        fontSize: 82,
        fontWeight: 800,
        color: theme.gold,
        lineHeight: 1.2,
      }}
    >
      省份排位赛
    </div>
    <div style={{ marginTop: 72, fontSize: 34, color: theme.text }}>
      1990 年：全国只有
    </div>
    <div
      style={{
        marginTop: 4,
        fontFamily: MONO_FONT,
        fontSize: 132,
        fontWeight: 800,
        color: theme.gold,
        lineHeight: 1,
      }}
    >
      {total}
    </div>
    <div style={{ fontSize: 34, color: theme.text }}>家上市公司</div>
    <div style={{ marginTop: 90, fontSize: 22, color: theme.muted }}>
      数据来源：Wind
    </div>
  </AbsoluteFill>
);
