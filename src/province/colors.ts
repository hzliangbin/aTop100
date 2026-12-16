import { interpolateColors } from "remotion";
import { theme } from "../theme";

export const HEAT_BASE = theme.panel;
export const HEAT_LOW = "#243052";
export const HEAT_HIGH = theme.gold;

export const yearRange = (counts: Record<string, number>) => {
  const values = Object.values(counts).filter((n) => n > 0);
  if (values.length === 0) return { min: 0, max: 0 };
  return { min: Math.min(...values), max: Math.max(...values) };
};

export const heatT = (count: number, min: number, max: number): number => {
  if (count <= 0) return 0;
  if (max <= min) return 1;
  return Math.min(1, Math.max(0, Math.sqrt((count - min) / (max - min))));
};

export const heatColor = (
  count: number,
  min: number,
  max: number,
): string =>
  count <= 0
    ? HEAT_BASE
    : interpolateColors(heatT(count, min, max), [0, 1], [HEAT_LOW, HEAT_HIGH]);
