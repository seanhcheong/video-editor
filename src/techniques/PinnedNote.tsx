// A small note pinned to one mark: a hairline leader draws from the mark to the note, then the note
// appears. It names the number that matters without a floating label. Place it inside the chart's
// box (position: relative); coordinates are pixels in that box.
// Technique source: lemo-opuscar dataviz demo (notes pinned to marks), reimplemented.
import React from "react";
import { interpolate } from "remotion";

const clamp = { extrapolateLeft: "clamp", extrapolateRight: "clamp" } as const;

export const PinnedNote: React.FC<{
  from: [number, number]; // the mark
  to: [number, number]; // where the note's left edge sits (vertically centred)
  p: number; // 0..1: leader draws over the first 60%, the note arrives over the last 50%
  color: string;
  children: React.ReactNode;
}> = ({ from, to, p, color, children }) => {
  const lp = interpolate(p, [0, 0.6], [0, 1], clamp);
  const np = interpolate(p, [0.5, 1], [0, 1], clamp);
  const x = from[0] + (to[0] - from[0]) * lp;
  const y = from[1] + (to[1] - from[1]) * lp;
  return (
    <>
      <svg style={{ position: "absolute", inset: 0, width: "100%", height: "100%", overflow: "visible", pointerEvents: "none" }}>
        {p > 0 ? <circle cx={from[0]} cy={from[1]} r={7} fill={color} /> : null}
        {lp > 0 ? <line x1={from[0]} y1={from[1]} x2={x} y2={y} stroke={color} strokeWidth={3} /> : null}
      </svg>
      <div style={{ position: "absolute", left: to[0] + 14, top: to[1], translate: `${(1 - np) * -8}px -50%`, opacity: np, whiteSpace: "nowrap" }}>
        {children}
      </div>
    </>
  );
};
