// Timing helpers. All take FRAMES (pass (t - start) * fps when you work in seconds).
// Technique source: lemo-opuscar swiss-motion demo (ease.js, MIT), reimplemented for Remotion.
import { Easing, interpolate } from "remotion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

/** The precise snap: slow start, hard landing, no overshoot. Pair it with linear for things being drawn. */
export const PRECISE = Easing.bezier(0.7, 0, 0.2, 1);

/** 0 → 1 between frame a and frame b, linear and clamped. */
export const seg = (f: number, a: number, b: number) => interpolate(f, [a, b], [0, 1], clamp);

/** Lands in place exactly at frame `end`, starting `dur` frames earlier. Use when the landing must hit the word. */
export const snap = (f: number, end: number, dur = 6) => PRECISE(seg(f, end - dur, end));

/** A stepped rise: n steps between frames a and b, each one snapping. "One cell at a time." */
export const steps = (f: number, a: number, b: number, n: number) => {
  const p = seg(f, a, b) * n;
  const i = Math.floor(p);
  if (i >= n) return 1;
  return (i + PRECISE(p - i)) / n;
};

/**
 * A value that snaps between keys: [[frameItLands, value], ...]. Each change starts `dur` frames
 * before its key. Use for a chart scale that grows when a bigger number arrives.
 */
export const track = (f: number, keys: [number, number][], dur = 6) => {
  let v = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [k, next] = keys[i];
    if (f < k - dur) break;
    const p = snap(f, k, dur);
    v = v + (next - v) * p;
    if (p < 1) break;
  }
  return v;
};
