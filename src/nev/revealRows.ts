import {
  SHIFT_FRAMES,
  VISIBLE_ROWS,
  revealStart,
  revealStateAt,
  stepFrames,
} from "./revealTimeline";
import type { NevProvince } from "./types";

export interface RevealRow {
  rank: number;
  province: string;
  rate: number;
  nevWan: number;
  totalWan: number;
  position: number; // row slots from the top; fractional while sliding
  appear: number; // 0..1
  boost: number; // 0..1 enlargement + gold highlight
  zIndex: number;
}

const clamp01 = (value: number): number => Math.min(1, Math.max(0, value));
const ramp = (value: number, from: number, to: number): number =>
  clamp01((value - from) / (to - from));
const easeOutCubic = (t: number): number => 1 - Math.pow(1 - clamp01(t), 3);

export const revealRowsAt = (
  time: number,
  provinces: NevProvince[],
  count: number,
): RevealRow[] => {
  const state = revealStateAt(time, count);
  if (!state) return [];
  const slide = easeOutCubic(ramp(time - state.start, 0, SHIFT_FRAMES));
  const rows: RevealRow[] = [];
  for (const province of provinces) {
    const start = revealStart(province.rank, count);
    if (time < start) continue;
    const slot = province.rank - state.rank;
    if (slot > VISIBLE_ROWS) continue;
    const age = time - start;
    const step = stepFrames(province.rank);
    const appear = easeOutCubic(ramp(age, 0, 4));
    const rise = easeOutCubic(ramp(age, 0, 5));
    const settle = 1 - ramp(age, Math.max(5, step - 12), step - 2);
    rows.push({
      rank: province.rank,
      province: province.province,
      rate: province.rate,
      nevWan: province.nevWan,
      totalWan: province.totalWan,
      position: slot === 0 ? 0 : slot - (1 - slide),
      appear,
      boost: rise * settle,
      zIndex: slot === 0 ? 2 : 1,
    });
  }
  return rows;
};
