import { describe, expect, it } from "vitest";
import {
  barWidthPct,
  changeColor,
  formatAmount,
  formatChange,
  rangeLabel,
  rowRevealIndex,
} from "../src/format";
import { INTRO_FRAMES, PAGE_FRAMES, pageStartFrame } from "../src/timeline";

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
  it("maps pages to frames", () => {
    expect(INTRO_FRAMES).toBe(120);
    expect(PAGE_FRAMES).toBe(150);
    expect(pageStartFrame(0)).toBe(120);
    expect(pageStartFrame(9)).toBe(1470);
  });
});
