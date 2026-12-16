import type { RankedProvince } from "./types";

export const INTRO_FRAMES = 120;
export const RACE_FRAMES = 1620;
export const OUTRO_FRAMES = 60;
export const TOTAL_FRAMES = INTRO_FRAMES + RACE_FRAMES + OUTRO_FRAMES; // 1800
export const FRAMES_PER_YEAR = 45;
export const FIRST_YEAR = 1990;
export const LAST_YEAR = 2026;
export const TOP_N = 12;

export const yearAt = (raceFrame: number): number => {
  if (raceFrame >= RACE_FRAMES) return LAST_YEAR;
  return (
    FIRST_YEAR +
    Math.min(35, Math.floor(Math.max(0, raceFrame) / FRAMES_PER_YEAR))
  );
};

export const rankProvinces = (
  counts: Record<string, number>,
  provinces: string[],
  n = TOP_N,
): RankedProvince[] => {
  const order = new Map(provinces.map((province, index) => [province, index]));
  return provinces
    .map((province) => ({ province, count: counts[province] ?? 0 }))
    .sort(
      (a, b) =>
        b.count - a.count ||
        (order.get(a.province) ?? 0) - (order.get(b.province) ?? 0),
    )
    .slice(0, n);
};
