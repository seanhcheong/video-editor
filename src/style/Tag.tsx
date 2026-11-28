import React from "react";
import { useCurrentFrame } from "remotion";
import { Sfx, SoundCue } from "./Sfx";
import { FONTS, presence, useStyle } from "./Style";
import { COLOR } from "./tokens";

/**
 * A small mono "the AI did this" tag: `cut 2.7s`, `n8n`, `prompt`.
 * Optional outline box around something in frame, with its label on top.
 * Positions in px on the 1080x1920 canvas.
 */
export const Tag: React.FC<{
  at: number;
  until?: number;
  label: string;
  x: number;
  y: number;
  /** draw an outline box of this size with the tag on its top-left corner */
  box?: { width: number; height: number };
  sound?: SoundCue;
}> = ({ at, until, label, x, y, box, sound }) => {
  const frame = useCurrentFrame();
  const s = useStyle();
  const p = presence(frame, at, until);
  return (
    <>
      <div style={{ position: "absolute", left: x, top: y, opacity: p }}>
        {box ? (
          <div
            style={{
              position: "absolute",
              left: 0,
              top: 0,
              width: box.width,
              height: box.height,
              border: `3px solid ${COLOR.accent}`,
              borderRadius: 6,
              clipPath: `inset(0 ${(1 - p) * 100}% 0 0)`,
            }}
          />
        ) : null}
        <div
          style={{
            position: "absolute",
            left: box ? -3 : 0,
            top: box ? -s.tag.size - 22 : 0,
            whiteSpace: "nowrap",
            background: COLOR.accent,
            color: COLOR.white,
            fontFamily: FONTS.mono,
            fontWeight: 500,
            fontSize: s.tag.size,
            padding: "6px 14px",
            borderRadius: s.tag.radius,
            translate: `0px ${(1 - p) * 10}px`,
          }}
        >
          {label}
        </div>
      </div>
      <Sfx at={at} cue={sound} />
    </>
  );
};
