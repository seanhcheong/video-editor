import React, { createContext, useContext } from "react";
import { loadFont as loadGeist } from "@remotion/google-fonts/Geist";
import { loadFont as loadGeistMono } from "@remotion/google-fonts/GeistMono";
import { loadFont as loadInstrumentSerif } from "@remotion/google-fonts/InstrumentSerif";
import { interpolate } from "remotion";
import { CANVAS, DUR, EASE, FONT_WEIGHTS, PRESETS, Preset, PresetName } from "./tokens";

const sans = loadGeist("normal", { weights: [...FONT_WEIGHTS.sans], subsets: ["latin"] });
const mono = loadGeistMono("normal", { weights: [...FONT_WEIGHTS.mono], subsets: ["latin"] });
const serif = loadInstrumentSerif("italic", { weights: [...FONT_WEIGHTS.serif], subsets: ["latin"] });

export const FONTS = {
  sans: sans.fontFamily,
  mono: mono.fontFamily,
  serif: serif.fontFamily,
} as const;

const StyleContext = createContext<Preset>(PRESETS.desk);

/** Wrap a whole video in this. The preset is the only style choice a video makes. */
export const Style: React.FC<{ preset: PresetName; children: React.ReactNode }> = ({ preset, children }) => (
  <StyleContext.Provider value={PRESETS[preset]}>{children}</StyleContext.Provider>
);

export const useStyle = () => useContext(StyleContext);

/** Seconds -> frames. */
export const sec = (s: number) => Math.round(s * CANVAS.fps);

/**
 * 0 -> 1 as something arrives at `start`, 1 -> 0 as it leaves at `end`
 * (frames, relative to the current sequence). Shared by every component, so
 * every move in every video has the same rhythm.
 */
export const presence = (frame: number, start: number, end?: number) => {
  const inP = interpolate(frame, [start, start + DUR.enter], [0, 1], {
    easing: EASE.in,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  if (end === undefined) return inP;
  const outP = interpolate(frame, [end - DUR.exit, end], [1, 0], {
    easing: EASE.out,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  return Math.min(inP, outP);
};
