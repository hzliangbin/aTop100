import { INTRO_FRAMES, OUTRO_FRAMES, PAGE_OVERLAP } from "./timeline";

export { INTRO_FRAMES, OUTRO_FRAMES, PAGE_OVERLAP };

export const VISIBLE_ROWS = 12;
export const ROW_HEIGHT = 106;
export const SHIFT_FRAMES = 8;
export const HOLD_FRAMES = 45;

export const stepFrames = (rank: number): number =>
  rank === 1 ? 50 : rank <= 3 ? 40 : rank <= 10 ? 30 : 22;

export const revealSpan = (count: number): number => {
  let span = 0;
  for (let rank = count; rank >= 1; rank -= 1) span += stepFrames(rank);
  return span;
};

export const revealStart = (rank: number, count: number): number => {
  let start = 0;
  for (let r = count; r > rank; r -= 1) start += stepFrames(r);
  return start;
};

export interface RevealState {
  rank: number;
  age: number;
  start: number;
}

export const revealStateAt = (
  time: number,
  count: number,
): RevealState | null => {
  if (time < 0) return null;
  let start = 0;
  for (let rank = count; rank >= 1; rank -= 1) {
    const frames = stepFrames(rank);
    if (time < start + frames) return { rank, age: time - start, start };
    start += frames;
  }
  const lastStart = start - stepFrames(1);
  return { rank: 1, age: time - lastStart, start: lastStart };
};

export const BOARD_START_FRAME = INTRO_FRAMES - PAGE_OVERLAP;

export const boardPhaseFrames = (count: number): number =>
  PAGE_OVERLAP + revealSpan(count) + HOLD_FRAMES;

export const totalFrames = (count: number): number =>
  BOARD_START_FRAME + boardPhaseFrames(count) + OUTRO_FRAMES + PAGE_OVERLAP;

export const TOTAL_FRAMES = totalFrames(31);
