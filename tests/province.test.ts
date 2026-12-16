import { describe, expect, it } from "vitest";
import {
  FRAMES_PER_YEAR,
  INTRO_FRAMES,
  LAST_YEAR,
  RACE_FRAMES,
  TOTAL_FRAMES,
  yearAt,
  rankProvinces,
} from "../src/province/timeline";
import { barWidthPct, tweenBarWidth } from "../src/province/raceMath";

describe("timeline", () => {
  it("keeps 1800 frames", () => {
    expect(INTRO_FRAMES).toBe(120);
    expect(RACE_FRAMES).toBe(1620);
    expect(FRAMES_PER_YEAR).toBe(45);
    expect(TOTAL_FRAMES).toBe(1800);
  });

  it("maps race frames to years", () => {
    expect(yearAt(0)).toBe(1990);
    expect(yearAt(44)).toBe(1990);
    expect(yearAt(45)).toBe(1991);
    expect(yearAt(1619)).toBe(2025);
    expect(yearAt(1620)).toBe(LAST_YEAR);
    expect(yearAt(1800)).toBe(LAST_YEAR);
  });

  it("ranks by count with stable canonical tie-break", () => {
    const provinces = ["北京", "天津", "河北"];
    const counts = { 北京: 5, 天津: 5, 河北: 9 };
    expect(rankProvinces(counts, provinces, 2)).toEqual([
      { province: "河北", count: 9 },
      { province: "北京", count: 5 },
    ]);
    expect(rankProvinces({ 北京: 3 }, provinces, 3)).toEqual([
      { province: "北京", count: 3 },
      { province: "天津", count: 0 },
      { province: "河北", count: 0 },
    ]);
  });
});

describe("raceMath", () => {
  it("scales bars against the year max", () => {
    expect(barWidthPct(910, 910)).toBe(100);
    expect(barWidthPct(455, 910)).toBe(50);
    expect(barWidthPct(10, 0)).toBe(0);
  });

  it("finishes the tween at 60% of the year interval", () => {
    expect(tweenBarWidth(10, 20, 100, 100, 0)).toBeCloseTo(10, 6);
    expect(tweenBarWidth(10, 20, 100, 100, 0.6)).toBeCloseTo(20, 6);
    expect(tweenBarWidth(10, 20, 100, 100, 1)).toBeCloseTo(20, 6);
  });

  it("starts from the previous year's geometry when the max changes", () => {
    expect(tweenBarWidth(6, 19, 6, 20, 0)).toBeCloseTo(100, 6);
    expect(tweenBarWidth(6, 19, 6, 20, 0.6)).toBeCloseTo(95, 6);
    expect(tweenBarWidth(4, 20, 6, 20, 0)).toBeCloseTo((4 / 6) * 100, 6);
    expect(tweenBarWidth(4, 20, 6, 20, 0.6)).toBeCloseTo(100, 6);
  });
});
