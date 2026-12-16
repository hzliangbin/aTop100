import { tweenBarWidth } from "../province/raceMath";
import type { RankedProvince } from "../province/types";
import { MONO_FONT, theme } from "../theme";

const BAR_BLUE = "#4C7DFF";
const WARM_GOLD = "#D99A3E";

export const RaceBars = ({
  ranked,
  current,
  previous,
  maxCount,
  progress,
}: {
  ranked: RankedProvince[];
  current: Record<string, number>;
  previous: Record<string, number>;
  maxCount: number;
  progress: number;
}) => {
  const previousMax = Math.max(...Object.values(previous));
  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
      {ranked.map((item, index) => {
        const width = tweenBarWidth(
          previous[item.province] ?? 0,
          current[item.province] ?? 0,
          previousMax,
          maxCount,
          progress,
        );
        const barColor =
          index === 0 ? theme.gold : index < 3 ? WARM_GOLD : BAR_BLUE;
        return (
          <div
            key={item.province}
            style={{
              display: "flex",
              alignItems: "center",
              height: 46,
              gap: 12,
            }}
          >
            <div
              style={{
                width: 34,
                textAlign: "right",
                fontFamily: MONO_FONT,
                fontSize: 22,
                color: index < 3 ? theme.gold : theme.muted,
              }}
            >
              {index + 1}
            </div>
            <div
              style={{
                width: 92,
                fontSize: 28,
                fontWeight: index < 3 ? 700 : 500,
                color: theme.text,
              }}
            >
              {item.province}
            </div>
            <div
              style={{
                flex: 1,
                height: 22,
                backgroundColor: theme.bar,
                borderRadius: 4,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${width}%`,
                  height: "100%",
                  backgroundColor: barColor,
                  borderRadius: 4,
                }}
              />
            </div>
            <div
              style={{
                width: 84,
                textAlign: "right",
                fontFamily: MONO_FONT,
                fontSize: 26,
                fontWeight: 600,
                color: index === 0 ? theme.gold : theme.text,
              }}
            >
              {item.count}
            </div>
          </div>
        );
      })}
    </div>
  );
};
