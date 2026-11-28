// Counting numbers that never jitter: every digit sits centred in a slot of the same width,
// so the number doesn't change width as it counts and its neighbours ("/100", "×") stay still.
// Technique source: lemo-opuscar countdown demo (slots(), MIT), reimplemented for Remotion.
import React from "react";

export const Slots: React.FC<{ text: string; slot?: number; style?: React.CSSProperties }> = ({ text, slot = 0.62, style }) => (
  <span style={{ whiteSpace: "nowrap", ...style }}>
    {[...text].map((ch, i) =>
      /[0-9]/.test(ch) ? (
        <span key={i} style={{ display: "inline-block", width: `${slot}em`, textAlign: "center" }}>
          {ch}
        </span>
      ) : (
        <span key={i}>{ch}</span>
      ),
    )}
  </span>
);
