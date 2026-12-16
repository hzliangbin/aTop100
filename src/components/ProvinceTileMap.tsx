import { heatColor, heatT, yearRange } from "../province/colors";
import { TILES, TILE_COLS, TILE_ROWS } from "../province/tileLayout";
import { MONO_FONT, theme } from "../theme";

const TILE_W = 90;
const TILE_H = 46;
const GAP = 6;
const MAP_W = TILE_COLS * TILE_W + (TILE_COLS - 1) * GAP;
const MAP_H = TILE_ROWS * TILE_H + (TILE_ROWS - 1) * GAP;

export const ProvinceTileMap = ({
  counts,
}: {
  counts: Record<string, number>;
}) => {
  const { min, max } = yearRange(counts);
  return (
    <div style={{ position: "relative", width: MAP_W, height: MAP_H }}>
      {TILES.map((tile) => {
        const count = counts[tile.province] ?? 0;
        const heat = heatT(count, min, max);
        const textColor =
          count <= 0 ? theme.muted : heat > 0.6 ? theme.bg : theme.text;
        return (
          <div
            key={tile.province}
            style={{
              position: "absolute",
              left: tile.col * (TILE_W + GAP),
              top: tile.row * (TILE_H + GAP),
              width: TILE_W,
              height: TILE_H,
              backgroundColor: heatColor(count, min, max),
              borderRadius: 4,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "center",
              lineHeight: 1.1,
            }}
          >
            <div
              style={{
                fontSize: tile.province.length >= 3 ? 18 : 20,
                fontWeight: 600,
                color: textColor,
              }}
            >
              {tile.province}
            </div>
            <div
              style={{
                fontFamily: MONO_FONT,
                fontSize: 16,
                color: textColor,
              }}
            >
              {count}
            </div>
          </div>
        );
      })}
      <div
        style={{
          position: "absolute",
          left: 6 * (TILE_W + GAP),
          top: 8 * (TILE_H + GAP),
          width: 2 * TILE_W + GAP,
          height: TILE_H,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          fontSize: 16,
          color: theme.muted,
        }}
      >
        本年最高：{max}
      </div>
    </div>
  );
};
