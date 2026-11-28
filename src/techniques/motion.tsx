// Premium motion, ported from lemo-opuscar (tools/lemo-opuscar): the 2.5D camera and depth blur of
// dark-keynote, the clip-reveal type and distance ripples of swiss-motion, the card slam of
// text-flash-cuts, the motion-blurred whip of living-screencast. Everything reads useCurrentFrame()
// itself, so it renders correctly inside <CameraMotionBlur> (which re-renders children at sub-frames).

import React, { createContext, useContext } from "react";
import { Easing, interpolate, useCurrentFrame } from "remotion";
import { CameraMotionBlur } from "@remotion/motion-blur";
import { PRECISE } from "./ease";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;
const ARRIVE = Easing.bezier(0.16, 1, 0.3, 1); // EASE.in from tokens: fast out, long settle

/** 0 → 1 from frame a over n frames, eased (default: arrive). */
export const ramp = (f: number, a: number, n: number, ease: (x: number) => number = ARRIVE) =>
  ease(interpolate(f, [a, a + n], [0, 1], clamp));

// ---------------------------------------------------------------- noise (opuscar core/lib.js)
const hash = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Smooth value noise, 0..1. */
export const vnoise = (x: number) => {
  const i = Math.floor(x);
  const f = x - i;
  const u = f * f * (3 - 2 * f);
  return hash(i) + (hash(i + 1) - hash(i)) * u;
};

// ---------------------------------------------------------------- 2.5D camera (dark-keynote)
// A layer at depth z is scaled s = 1 / (1/zoom - z): z > 0 is nearer the lens and moves more,
// z < 0 sits back and moves less. Far and near layers soften with distance from the focus plane.

type Cam = { zoom: number; x: number; y: number; focus: number };
const CamCtx = createContext<Cam>({ zoom: 1, x: 0, y: 0, focus: 0 });

/** Wrap a scene. zoom/x/y may be functions of the frame; drift adds a few px of handheld float. */
export const Camera: React.FC<{
  zoom?: number | ((f: number) => number);
  x?: number | ((f: number) => number);
  y?: number | ((f: number) => number);
  focus?: number;
  drift?: number;
  children: React.ReactNode;
}> = ({ zoom = 1, x = 0, y = 0, focus = 0, drift = 3, children }) => {
  const f = useCurrentFrame();
  const v = (p: number | ((f: number) => number)) => (typeof p === "function" ? p(f) : p);
  const dx = (vnoise(f / 45) - 0.5) * 2 * drift;
  const dy = (vnoise(f / 52 + 17) - 0.5) * 2 * drift;
  return (
    <CamCtx.Provider value={{ zoom: v(zoom), x: v(x) + dx, y: v(y) + dy, focus }}>
      <div style={{ position: "absolute", inset: 0, overflow: "hidden" }}>{children}</div>
    </CamCtx.Provider>
  );
};

/** A plane inside a Camera. Origin is the frame centre (540, 960). */
export const Layer: React.FC<{ z?: number; blurPerUnit?: number; children: React.ReactNode; style?: React.CSSProperties }> = ({
  z = 0,
  blurPerUnit = 40,
  children,
  style,
}) => {
  const c = useContext(CamCtx);
  const s = 1 / (1 / c.zoom - z);
  const blur = Math.abs(z - c.focus) * blurPerUnit;
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        transformOrigin: "540px 960px",
        transform: `translate(${-c.x * s}px, ${-c.y * s}px) scale(${s})`,
        filter: blur > 0.3 ? `blur(${blur.toFixed(2)}px)` : undefined,
        ...style,
      }}
    >
      {children}
    </div>
  );
};

// ---------------------------------------------------------------- type (swiss-motion, text-flash-cuts)

/** Words rise out of a clip rect from below their baseline, one after another. Never a fade. */
export const ClipRise: React.FC<{
  words: { text: string; style?: React.CSSProperties }[];
  at: number; // frame
  stagger?: number; // frames between words
  dur?: number;
  out?: number; // frame the words leave upward
  style?: React.CSSProperties;
}> = ({ words, at, stagger = 3, dur = 8, out, style }) => {
  const f = useCurrentFrame();
  return (
    <span style={{ display: "inline-flex", flexWrap: "wrap", alignItems: "baseline", ...style }}>
      {words.map((w, i) => {
        const p = ramp(f, at + i * stagger, dur);
        const q = out === undefined ? 0 : ramp(f, out + i * 2, 6, PRECISE);
        // the word's own style sits on the clip box, so its gap (0.24em) scales with its own size
        return (
          <span key={i} style={{ display: "inline-block", overflow: "hidden", paddingBottom: "0.14em", marginBottom: "-0.14em", marginRight: i < words.length - 1 ? "0.24em" : 0, ...w.style }}>
            <span style={{ display: "inline-block", transform: `translateY(${(1 - p) * 115 - q * 115}%)` }}>{w.text}</span>
          </span>
        );
      })}
    </span>
  );
};

/** Card slam: lands at 1.08x, 1.02x, then 1.0 on the next two frames, with a 2 px settle. No spring. */
export const slam = (f: number, at: number) => {
  const d = f - at;
  if (d < 0) return { scale: 0, x: 0, y: 0, on: false };
  const scale = d < 1 ? 1.08 : d < 2 ? 1.02 : 1;
  const j = d < 2 ? 2 : 0;
  return { scale, x: Math.round((hash(at + Math.floor(d)) - 0.5) * 2 * j), y: Math.round((hash(at + 9 + Math.floor(d)) - 0.5) * 2 * j), on: true };
};

export const Slam: React.FC<{ at: number; children: React.ReactNode; style?: React.CSSProperties }> = ({ at, children, style }) => {
  const f = useCurrentFrame();
  const s = slam(f, at);
  if (!s.on) return null;
  return <span style={{ display: "inline-block", transform: `translate(${s.x}px, ${s.y}px) scale(${s.scale})`, ...style }}>{children}</span>;
};

// ---------------------------------------------------------------- flights (dark-keynote)

/** A point along a curved flight from a to b at progress p, bending by `bend` px; angle follows the tangent. */
export const flight = (p: number, a: [number, number], b: [number, number], bend = 160) => {
  const mx = (a[0] + b[0]) / 2;
  const my = (a[1] + b[1]) / 2;
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = Math.hypot(dx, dy) || 1;
  const c: [number, number] = [mx - (dy / len) * bend, my + (dx / len) * bend];
  const u = 1 - p;
  const x = u * u * a[0] + 2 * u * p * c[0] + p * p * b[0];
  const y = u * u * a[1] + 2 * u * p * c[1] + p * p * b[1];
  const tx = 2 * u * (c[0] - a[0]) + 2 * p * (b[0] - c[0]);
  const ty = 2 * u * (c[1] - a[1]) + 2 * p * (b[1] - c[1]);
  return { x, y, angle: (Math.atan2(ty, tx) * 180) / Math.PI };
};

/** Ripple ordered by distance from a cause: the start frame for an element at (x, y). */
export const rippleAt = (at: number, from: [number, number], x: number, y: number, framesPer100px = 1.2) =>
  at + (Math.hypot(x - from[0], y - from[1]) / 100) * framesPer100px;

// ---------------------------------------------------------------- transitions

type Rect = { x: number; y: number; w: number; h: number; r: number };
/** UI expand / collapse: children clipped to a rounded rect that moves between two rects. */
export const Expand: React.FC<{ from: Rect; to: Rect; at: number; dur?: number; children: React.ReactNode; shadow?: boolean }> = ({
  from,
  to,
  at,
  dur = 9,
  children,
  shadow = true,
}) => {
  const f = useCurrentFrame();
  const p = ramp(f, at, dur, Easing.bezier(0.22, 1, 0.36, 1));
  const m = (a: number, b: number) => a + (b - a) * p;
  const r = { x: m(from.x, to.x), y: m(from.y, to.y), w: m(from.w, to.w), h: m(from.h, to.h), r: m(from.r, to.r) };
  return (
    <div
      style={{
        position: "absolute",
        left: r.x,
        top: r.y,
        width: r.w,
        height: r.h,
        borderRadius: r.r,
        overflow: "hidden",
        boxShadow: shadow && r.w < 1060 ? "0 30px 70px rgba(0,0,0,0.30)" : "none",
      }}
    >
      {children}
    </div>
  );
};

/** Motion blur for fast graphics (flights, whips, slams). Don't wrap video: it re-renders per sample. */
export const Blur: React.FC<{ children: React.ReactNode; samples?: number }> = ({ children, samples = 8 }) => (
  <CameraMotionBlur shutterAngle={200} samples={samples}>
    {children}
  </CameraMotionBlur>
);
