export const INTRO_FRAMES = 120;
export const PAGE_FRAMES = 150;
export const PAGE_OVERLAP = 12;
export const OUTRO_FRAMES = 180;
export const TOTAL_FRAMES = 1800;

export const pageStartFrame = (pageIndex: number): number =>
  INTRO_FRAMES + pageIndex * PAGE_FRAMES;
