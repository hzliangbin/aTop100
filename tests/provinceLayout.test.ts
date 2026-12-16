import { describe, expect, it } from "vitest";
import {
  PROVINCES,
  TILES,
  TILE_BY_PROVINCE,
  TILE_COLS,
  TILE_ROWS,
} from "../src/province/tileLayout";
import {
  HEAT_BASE,
  HEAT_HIGH,
  HEAT_LOW,
  heatColor,
  heatT,
  yearRange,
} from "../src/province/colors";

describe("tile layout", () => {
  it("covers all 31 provinces exactly once", () => {
    expect(PROVINCES).toHaveLength(31);
    expect(TILES).toHaveLength(31);
    expect(new Set(TILES.map((t) => t.province)).size).toBe(31);
    expect(new Set(TILES.map((t) => `${t.col},${t.row}`)).size).toBe(31);
    expect(new Set(TILES.map((t) => t.province))).toEqual(new Set(PROVINCES));
    expect(Object.keys(TILE_BY_PROVINCE)).toHaveLength(31);
  });

  it("keeps coordinates inside the grid", () => {
    for (const tile of TILES) {
      expect(tile.col).toBeGreaterThanOrEqual(0);
      expect(tile.col).toBeLessThan(TILE_COLS);
      expect(tile.row).toBeGreaterThanOrEqual(0);
      expect(tile.row).toBeLessThan(TILE_ROWS);
    }
  });
});

describe("heat scale", () => {
  it("ignores zeros when computing the year range", () => {
    expect(yearRange({ 广东: 910, 青海: 10, 北京: 0 })).toEqual({ min: 10, max: 910 });
    expect(yearRange({ 北京: 0 })).toEqual({ min: 0, max: 0 });
  });

  it("maps endpoints and handles degenerate ranges", () => {
    expect(heatT(10, 10, 910)).toBe(0);
    expect(heatT(910, 10, 910)).toBe(1);
    expect(heatT(0, 10, 910)).toBe(0);
    expect(heatT(5, 5, 5)).toBe(1);
  });

  it("uses a distinct base color for zero and the theme endpoints", () => {
    expect(HEAT_BASE).not.toBe(HEAT_LOW);
    expect(heatColor(0, 10, 910)).toBe(HEAT_BASE);
    expect(HEAT_HIGH).toBe("#F5C451");
  });
});
