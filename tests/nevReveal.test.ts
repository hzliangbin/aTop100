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

import { revealRowsAt } from "../src/nev/revealRows";
import type { NevProvince } from "../src/nev/types";

const province = (rank: number): NevProvince => ({
  rank,
  province: `省${rank}`,
  rate: 80 - rank,
  nevWan: rank,
  totalWan: rank * 2,
  yicheRate: null,
  yicheDiff: null,
});

const provinces = (count: number): NevProvince[] =>
  Array.from({ length: count }, (_, index) => province(index + 1));

describe("nev reveal rows", () => {
  it("returns nothing before the first reveal", () => {
    expect(revealRowsAt(-1, provinces(31), 31)).toEqual([]);
  });

  it("pops the first province in at slot 0, enlarged", () => {
    expect(revealRowsAt(0, provinces(31), 31)).toEqual([
      expect.objectContaining({
        rank: 31,
        position: 0,
        appear: 0,
        boost: 0,
        zIndex: 2,
      }),
    ]);
    const row = revealRowsAt(5, provinces(31), 31)[0];
    expect(row).toMatchObject({ rank: 31, position: 0, appear: 1, boost: 1, zIndex: 2 });
  });

  it("settles the enlargement before the next province appears", () => {
    expect(revealRowsAt(15, provinces(31), 31)[0].boost).toBeCloseTo(0.5);
    expect(revealRowsAt(20, provinces(31), 31)[0].boost).toBe(0);
  });

  it("pushes older rows down by one slot over SHIFT_FRAMES", () => {
    const at = (time: number) => {
      const rows = revealRowsAt(time, provinces(31), 31);
      return {
        newest: rows.find((row) => row.rank === 30)!,
        old: rows.find((row) => row.rank === 31)!,
      };
    };
    expect(at(22)).toMatchObject({
      newest: { position: 0, zIndex: 2 },
      old: { position: 0, zIndex: 1 },
    });
    expect(at(26).old.position).toBeCloseTo(0.875);
    expect(at(30).old.position).toBe(1);
    expect(at(30).newest.position).toBe(0);
  });

  it("keeps the clipped 13th slot until it scrolls out", () => {
    const fifteen = provinces(14);
    // newest rank 2 → ranks 2..14 fill slots 0..12
    expect(revealRowsAt(338, fifteen, 14)).toHaveLength(13);
    expect(revealRowsAt(346, fifteen, 14).find((row) => row.rank === 14)?.position).toBe(12);
    // newest rank 1 → rank 14 falls to slot 13 and is dropped
    const finalPhase = revealRowsAt(378, fifteen, 14);
    expect(finalPhase).toHaveLength(13);
    expect(finalPhase.some((row) => row.rank === 14)).toBe(false);
    expect(finalPhase.find((row) => row.rank === 13)?.position).toBeCloseTo(11);
  });

  it("holds the final layout after all 31 are revealed", () => {
    const rows = revealRowsAt(900, provinces(31), 31);
    expect(rows).toHaveLength(13);
    expect(rows.map((row) => row.rank)).toEqual(
      Array.from({ length: 13 }, (_, index) => index + 1),
    );
    expect(rows[0]).toMatchObject({ rank: 1, position: 0, appear: 1, boost: 0 });
    expect(rows[12].position).toBe(12);
    for (const row of rows) expect(row.boost).toBe(0);
  });
});

describe("nev reveal pop timing", () => {
  it("pops the newest row in over 2 frames so it covers the row beneath", () => {
    const newest = revealRowsAt(23, provinces(31), 31).find(
      (row) => row.rank === 30,
    )!;
    expect(newest.appear).toBeCloseTo(0.875);
  });
});
