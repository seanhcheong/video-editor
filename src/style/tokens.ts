// Your look lives here. Every component reads from these values, so change them
// once and every video follows. Describe the same choices in words in STYLE.md.
import { Easing } from "remotion";

export const CANVAS = { width: 1080, height: 1920, fps: 30 } as const;

// What Instagram / TikTok / Shorts cover on a 1080x1920 video. Keep text and faces inside.
export const SAFE = {
  top: 270, // top 14%
  bottom: 670, // bottom 35%
  side: 65, // 6% each side
} as const;

export const COLOR = {
  text: "#FFFFFF",
  upcoming: "rgba(255,255,255,0.55)", // caption words not yet said
  accent: "#FFD400", // emphasised words, highlights
  paper: "#F7F7F5", // light backgrounds (paper panels in some effects)
  line: "#E6E6E3", // borders on paper
} as const;

// Any font works: system fonts here, or load one with @remotion/google-fonts.
export const FONT = {
  sans: "Helvetica Neue, Arial, sans-serif",
  serif: "Georgia, 'Times New Roman', serif",
  mono: "Menlo, Monaco, monospace",
  weight: 800,
} as const;

export const CAPTION = {
  y: 1180, // vertical centre of the caption line (just above the bottom safe zone)
  size: 64,
  maxWords: 4,
  maxChars: 22,
  breakGap: 0.35, // s of silence that starts a new caption
  shadow: "0 4px 18px rgba(0,0,0,0.45)",
} as const;

export const EASE = {
  in: Easing.bezier(0.2, 0.8, 0.2, 1),
} as const;

export const DUR = { enter: 6 } as const; // frames
