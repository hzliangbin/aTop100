export const INTRO_FRAMES = 90;
export const PAGE_DURATIONS = [
  120, 120, 120, 120, 120, 150, 150, 210, 240, 300,
] as const;
export const PAGE_OVERLAP = 12;
export const OUTRO_FRAMES = 60;
export const TOTAL_FRAMES = 1800;

export const pageDuration = (pageIndex: number): number =>
  PAGE_DURATIONS[pageIndex];

export const pageStartFrame = (pageIndex: number): number =>
  INTRO_FRAMES +
  PAGE_DURATIONS.slice(0, pageIndex).reduce(
    (sum, duration) => sum + duration,
    0,
  );
