export const formatAmount = (n: number): string => n.toFixed(2);

export const formatChange = (n: number): string =>
  `${n > 0 ? "+" : ""}${n.toFixed(2)}%`;

export const changeColor = (n: number): string =>
  n > 0 ? "#FF4D4F" : n < 0 ? "#00C48C" : "#8A93A6";

export const rangeLabel = (lower: number, upper: number): string =>
  `${lower}–${upper}`;

export const barWidthPct = (amount: number, maxAmount: number): number =>
  maxAmount > 0 ? (amount / maxAmount) * 100 : 0;

export const rowRevealIndex = (index: number, count: number): number =>
  count - 1 - index;
