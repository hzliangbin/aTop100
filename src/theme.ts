export const theme = {
  bg: "#0B0E14",
  panel: "#151B28",
  text: "#F2F4F8",
  muted: "#8A93A6",
  divider: "#242C3D",
  bar: "#2A3550",
  up: "#FF4D4F",
  down: "#00C48C",
  neutral: "#8A93A6",
  gold: "#F5C451",
} as const;

// Douyin overlays the right action bar, top search icon and bottom caption
// on top of the 1080x1920 frame, so content stays inside this safe area.
export const SAFE = {
  top: 168,
  right: 208,
  bottom: 240,
  left: 96,
} as const;

export const FONT =
  '"PingFang SC", "Hiragino Sans GB", "Microsoft YaHei", sans-serif';

export const MONO_FONT =
  '"SF Mono", "Menlo", "PingFang SC", "Hiragino Sans GB", monospace';
