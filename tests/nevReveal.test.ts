import { describe, expect, it } from "vitest";
import {
  BOARD_START_FRAME,
  HOLD_FRAMES,
  OUTRO_FRAMES,
  PAGE_OVERLAP,
  ROW_HEIGHT,
  SHIFT_FRAMES,
  TOTAL_FRAMES,
  VISIBLE_ROWS,
  boardPhaseFrames,
  revealSpan,
  revealStart,
  revealStateAt,
  stepFrames,
  totalFrames,
} from "../src/nev/revealTimeline";

describe("nev reveal timeline", () => {
  it("exposes the fixed layout and timing constants", () => {
    expect(VISIBLE_ROWS).toBe(12);
    expect(ROW_HEIGHT).toBe(106);
    expect(SHIFT_FRAMES).toBe(8);
    expect(HOLD_FRAMES).toBe(45);
    expect(PAGE_OVERLAP).toBe(12);
    expect(OUTRO_FRAMES).toBe(60);
    expect(BOARD_START_FRAME).toBe(78);
  });

  it("paces the reveal slower toward the top ranks", () => {
    expect(stepFrames(31)).toBe(22);
    expect(stepFrames(11)).toBe(22);
    expect(stepFrames(10)).toBe(30);
    expect(stepFrames(4)).toBe(30);
    expect(stepFrames(3)).toBe(40);
    expect(stepFrames(2)).toBe(40);
    expect(stepFrames(1)).toBe(50);
  });

  it("spans 802 reveal frames and starts each rank at its offset", () => {
    expect(revealSpan(31)).toBe(802);
    expect(revealStart(31, 31)).toBe(0);
    expect(revealStart(30, 31)).toBe(22);
    expect(revealStart(11, 31)).toBe(440);
    expect(revealStart(10, 31)).toBe(462);
    expect(revealStart(1, 31)).toBe(752);
    expect(revealSpan(3)).toBe(130);
    expect(revealStart(1, 3)).toBe(80);
  });

  it("reports the newest rank for a reveal-clock time", () => {
    expect(revealStateAt(-1, 31)).toBeNull();
    expect(revealStateAt(0, 31)).toEqual({ rank: 31, age: 0, start: 0 });
    expect(revealStateAt(21, 31)).toEqual({ rank: 31, age: 21, start: 0 });
    expect(revealStateAt(22, 31)).toEqual({ rank: 30, age: 0, start: 22 });
    expect(revealStateAt(752, 31)).toEqual({ rank: 1, age: 0, start: 752 });
    expect(revealStateAt(900, 31)).toEqual({ rank: 1, age: 148, start: 752 });
    expect(revealStateAt(0, 3)).toEqual({ rank: 3, age: 0, start: 0 });
    expect(revealStateAt(40, 3)).toEqual({ rank: 2, age: 0, start: 40 });
    expect(revealStateAt(80, 3)).toEqual({ rank: 1, age: 0, start: 80 });
  });

  it("derives the board phase and the 1009-frame total from the count", () => {
    expect(boardPhaseFrames(31)).toBe(859);
    expect(totalFrames(31)).toBe(1009);
    expect(TOTAL_FRAMES).toBe(1009);
    expect(boardPhaseFrames(3)).toBe(187);
    expect(totalFrames(3)).toBe(337);
  });
});
