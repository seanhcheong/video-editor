// A line chart that draws itself left to right, with a dot riding the tip while it draws.
// Points are pixels inside a width × height box. `p` is 0..1 of the line's length: drive it linearly
// (lines being drawn are linear; only arrivals ease).
// Technique source: lemo-opuscar dataviz demo (pencilStroke returning the tip, MIT), reimplemented.
import React from "react";

type Pt = [number, number];

export const pointAt = (pts: Pt[], p: number): { drawn: Pt[]; tip: Pt } => {
  const lens = pts.slice(1).map((q, i) => Math.hypot(q[0] - pts[i][0], q[1] - pts[i][1]));
  const total = lens.reduce((a, b) => a + b, 0);
  let left = Math.max(0, Math.min(1, p)) * total;
  const drawn: Pt[] = [pts[0]];
  for (let i = 0; i < lens.length; i++) {
    if (left >= lens[i]) {
      drawn.push(pts[i + 1]);
      left -= lens[i];
      continue;
    }
    const k = lens[i] ? left / lens[i] : 0;
    drawn.push([pts[i][0] + (pts[i + 1][0] - pts[i][0]) * k, pts[i][1] + (pts[i + 1][1] - pts[i][1]) * k]);
    break;
  }
  return { drawn, tip: drawn[drawn.length - 1] };
};

export const DrawnLine: React.FC<{
  pts: Pt[];
  p: number;
  width: number;
  height: number;
  color: string;
  stroke?: number;
  tip?: boolean;
  children?: React.ReactNode; // extra SVG drawn on top (marks, labels)
}> = ({ pts, p, width, height, color, stroke = 6, tip = true, children }) => {
  const { drawn, tip: at } = pointAt(pts, p);
  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ position: "absolute", inset: 0, overflow: "visible" }}>
      {p > 0 ? (
        <polyline points={drawn.map((q) => q.join(",")).join(" ")} fill="none" stroke={color} strokeWidth={stroke} strokeLinejoin="round" strokeLinecap="round" />
      ) : null}
      {tip && p > 0 && p < 1 ? <circle cx={at[0]} cy={at[1]} r={stroke * 1.6} fill={color} /> : null}
      {children}
    </svg>
  );
};
