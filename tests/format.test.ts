import { describe, expect, it } from "vitest";
import {
  barWidthPct,
  changeColor,
  formatAmount,
  formatChange,
  rangeLabel,
  rowRevealIndex,
} from "../src/format";
import {
  INTRO_FRAMES,
  OUTRO_FRAMES,
  PAGE_DURATIONS,
  TOTAL_FRAMES,
  pageStartFrame,
} from "../src/timeline";

describe("formatAmount", () => {
  it("keeps two decimals", () => {
    expect(formatAmount(33.567)).toBe("33.57");
    expect(formatAmount(252.9746)).toBe("252.97");
  });
});

describe("formatChange", () => {
  it("adds sign for positive and keeps negative", () => {
    expect(formatChange(10.0155)).toBe("+10.02%");
    expect(formatChange(-9.9851)).toBe("-9.99%");
    expect(formatChange(0)).toBe("0.00%");
  });
});

describe("changeColor", () => {
  it("uses A-share semantics", () => {
    expect(changeColor(0.01)).toBe("#FF4D4F");
    expect(changeColor(-0.01)).toBe("#00C48C");
    expect(changeColor(0)).toBe("#8A93A6");
  });
});

describe("rangeLabel", () => {
  it("uses en dash", () => {
    expect(rangeLabel(91, 100)).toBe("91–100");
  });
});

describe("barWidthPct", () => {
  it("scales every stock against the top stock at 100%", () => {
    expect(barWidthPct(252.9746, 252.9746)).toBeCloseTo(100, 6);
    expect(barWidthPct(36.5, 252.9746)).toBeCloseTo(14.428, 3);
    expect(barWidthPct(0, 252.9746)).toBe(0);
  });
});

describe("rowRevealIndex", () => {
  it("reveals the lowest-ranked row first and the top row last", () => {
    expect(rowRevealIndex(0, 10)).toBe(9);
    expect(rowRevealIndex(9, 10)).toBe(0);
  });
});

describe("timeline", () => {
  it("uses a ramped schedule and keeps 60 seconds", () => {
    expect(INTRO_FRAMES).toBe(90);
    expect(OUTRO_FRAMES).toBe(60);
    expect(PAGE_DURATIONS).toEqual([
      120, 120, 120, 120, 120, 150, 150, 210, 240, 300,
    ]);
    expect(pageStartFrame(0)).toBe(90);
    expect(pageStartFrame(9)).toBe(1440);
    expect(pageStartFrame(10)).toBe(1740);
    expect(
      INTRO_FRAMES +
        PAGE_DURATIONS.reduce((sum, duration) => sum + duration, 0) +
        OUTRO_FRAMES,
    ).toBe(TOTAL_FRAMES);
    expect(TOTAL_FRAMES).toBe(1800);
  });
});
