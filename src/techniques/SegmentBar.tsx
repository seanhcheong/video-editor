// A progress bar made of separate segments that light one at a time, like an instrument readout.
// Reads as "measured", where a smooth fill reads as "loading". `value` is the end state (0..1),
// `p` how far the count has got (0..1); drive `p` with the same curve as the number beside it.
// Technique source: lemo-opuscar countdown demo (ten-segment sub-second bar), reimplemented.
import React from "react";

export const SegmentBar: React.FC<{
  value: number;
  p: number;
  n?: number;
  color: string;
  track: string;
  height?: number;
  gap?: number;
  style?: React.CSSProperties;
}> = ({ value, p, n = 10, color, track, height = 18, gap = 6, style }) => {
  const lit = value * n * p;
  return (
    <div style={{ display: "flex", gap, height, ...style }}>
      {Array.from({ length: n }).map((_, i) => {
        const k = Math.max(0, Math.min(1, lit - i)); // the segment being reached fills part-way
        return (
          <div key={i} style={{ flex: 1, borderRadius: 4, background: track, overflow: "hidden" }}>
            <div style={{ width: `${k * 100}%`, height: "100%", background: color }} />
          </div>
        );
      })}
    </div>
  );
};
