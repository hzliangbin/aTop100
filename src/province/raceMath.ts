const clamp01 = (n: number) => Math.min(1, Math.max(0, n));

export const barWidthPct = (count: number, max: number): number =>
  max > 0 ? (count / max) * 100 : 0;

export const tweenBarWidth = (
  prev: number,
  curr: number,
  prevMax: number,
  currMax: number,
  progress: number,
): number => {
  const p = clamp01(progress / 0.6);
  const eased = p * p * (3 - 2 * p);
  const start = barWidthPct(prev, prevMax);
  const end = barWidthPct(curr, currMax);
  return start + (end - start) * eased;
};
