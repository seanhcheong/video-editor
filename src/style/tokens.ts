// Every visual value in every video comes from here. A video never sets its
// own colours, fonts, sizes or easing: it picks a preset and composes the
// components in src/style/. Change a value here and every video changes.
// STYLE.md explains each value in words.

import { Easing } from "remotion";

// ---------------------------------------------------------------- canvas

export const CANVAS = { width: 1080, height: 1920, fps: 30 } as const;

// What the Instagram app covers on a 1080x1920 Reel. Keep anything that
// matters inside SAFE. Faces too.
export const SAFE = {
  top: Math.round(1920 * 0.14), // 269
  bottom: Math.round(1920 * 0.35), // 672 from the bottom -> content ends at y=1248
  side: Math.round(1080 * 0.06), // 65
  buttons: { width: Math.round(1080 * 0.21), height: Math.round(1920 * 0.4) }, // bottom-right
  get maxY() {
    return 1920 - this.bottom; // 1248
  },
  // The profile grid shows the middle 1080x1440 of the cover.
  grid: { top: 240, bottom: 1680 },
} as const;

// ---------------------------------------------------------------- colour

export const COLOR = {
  ink: "#0B0B0C",
  paper: "#F5F4F0",
  white: "#FFFFFF",
  accent: "#3B82F6", // the one accent, shared by both presets
  card: "#111214", // window cards
  cardLine: "#26282C",
  cardText: "#E8E6E1",
  muted: "#8A8D93",
  dots: ["#FF5F57", "#FEBC2E", "#28C840"], // window controls
} as const;

// ---------------------------------------------------------------- type

export const FONT_WEIGHTS = {
  sans: ["500", "700", "800"],
  mono: ["500"],
  serif: ["400"],
} as const;

// ---------------------------------------------------------------- motion
// Quick and punchy. No overshoot, no bouncy springs.

export const EASE = {
  // fast out, long settle: everything that arrives
  in: Easing.bezier(0.16, 1, 0.3, 1),
  // slow start, fast finish: everything that leaves
  out: Easing.bezier(0.7, 0, 0.84, 0),
  // zooms
  zoom: Easing.bezier(0.22, 1, 0.36, 1),
} as const;

/** Durations in frames at 30 fps. */
export const DUR = {
  enter: 5, // 167 ms
  exit: 4, // 133 ms
  zoom: 6, // 200 ms
  wordFill: 2, // 67 ms: a caption word turning on
  minOnScreen: 18, // 600 ms: shortest a card may stay up
} as const;

export const ZOOM = {
  punch: 1.12, // normal emphasis
  big: 1.25, // the big moment, once or twice a video
} as const;

// Movement distances in px.
export const MOVE = {
  rise: 28, // cards rise this far as they enter
  scaleFrom: 0.94, // cards start at this scale
} as const;

// ---------------------------------------------------------------- sound
// Linear volumes for effects, relative to a voice mastered around -14 LUFS.
// Keep effects under the voice; check levels after every change.

export const SFX_VOLUME = {
  soft: 0.16, // word fills, small tags
  normal: 0.26, // cards, zooms
  hit: 0.34, // the hook, the big moment
} as const;

// ---------------------------------------------------------------- presets

export type PresetName = "desk" | "split";

export type Preset = {
  name: PresetName;
  caption: {
    family: "sans";
    weight: number;
    size: number; // px
    color: string;
    upcoming: string; // words not yet said
    maxWords: number;
    maxChars: number;
    breakGap: number; // seconds of silence that end a phrase
    lineHeight: number;
    letterSpacing: string;
    shadow: string; // legibility over footage, never a glow
    /** centre of the caption block, px from top */
    y: number;
    emphasis: {
      family: "serif" | "sans";
      italic: boolean;
      uppercase: boolean;
      size: number;
      color: string;
    };
  };
  hook: { size: number; subSize: number; radius: number; padX: number; padY: number; y: number };
  card: { radius: number; width: number; titleSize: number; bodySize: number };
  tag: { size: number; radius: number };
};

export const PRESETS: Record<PresetName, Preset> = {
  // Full-frame phone footage. Talking to camera, stories, opinions.
  desk: {
    name: "desk",
    caption: {
      family: "sans",
      weight: 700,
      size: 66,
      color: COLOR.white,
      upcoming: "rgba(255,255,255,0.38)",
      maxWords: 5,
      maxChars: 26,
      breakGap: 0.35,
      lineHeight: 1.08,
      letterSpacing: "-0.02em",
      shadow: "0 2px 10px rgba(0,0,0,0.35)",
      y: 1110,
      emphasis: { family: "sans", italic: false, uppercase: false, size: 66, color: COLOR.accent },
    },
    hook: { size: 78, subSize: 38, radius: 36, padX: 52, padY: 30, y: SAFE.top + 24 },
    card: { radius: 28, width: 900, titleSize: 30, bodySize: 32 },
    tag: { size: 26, radius: 10 },
  },
  // Card or screenshot on top, face in a rounded frame below. Tutorials.
  split: {
    name: "split",
    caption: {
      family: "sans",
      weight: 800,
      size: 104,
      color: COLOR.ink,
      upcoming: "rgba(11,11,12,0)",
      maxWords: 3,
      maxChars: 16,
      breakGap: 0.25,
      lineHeight: 1.0,
      letterSpacing: "-0.035em",
      shadow: "none",
      y: 880,
      emphasis: { family: "serif", italic: true, uppercase: true, size: 132, color: COLOR.ink },
    },
    hook: { size: 112, subSize: 44, radius: 0, padX: 0, padY: 0, y: SAFE.top + 40 },
    card: { radius: 26, width: 950, titleSize: 28, bodySize: 30 },
    tag: { size: 26, radius: 10 },
  },
};

export const SPLIT_LAYOUT = {
  background: COLOR.paper,
  cardArea: { top: SAFE.top, bottom: 800 }, // where the card/screenshot sits
  face: { top: 960, radius: 56, side: 0 }, // rounded frame, bleeds off the bottom
} as const;

// ---------------------------------------------------------------- stage preset
// The second look (STYLE.md "Preset: stage"). Shares COLOR.accent, ink, card and the fonts;
// adds its own grounds, face-card boxes and wipe timing. Reference: videos/2026-11-26-style-extract-demo.

export const STAGE = {
  paper: "#F7F7F5", // white ground
  grey: "#9A9A9A", // mono labels on white
  line: "#E6E6E3", // card borders on white
  // the face's three sizes; it moves between them with EASE.zoom in DUR_STAGE.shrink
  face: {
    full: { x: 0, y: 0, w: 1080, h: 1920, r: 0 },
    card: { x: 65, y: 330, w: 430, h: 764, r: 44 }, // face left, graphic right
    small: { x: 65, y: 990, w: 200, h: 260, r: 28 }, // graphic takes the frame; never a circle
  },
  wipe: 14, // frames for the circle wipe that flips white <-> black, only at a new section
  accentDelay: 9, // frames the serif accent word lands after the rest of the line
  shrink: 9, // frames for a face resize
} as const;
