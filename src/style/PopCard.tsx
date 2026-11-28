import React from "react";
import { Img, interpolate, staticFile, useCurrentFrame } from "remotion";
import { Sfx, SoundCue } from "./Sfx";
import { FONTS, presence, useStyle } from "./Style";
import { COLOR, MOVE, SAFE } from "./tokens";

/**
 * A dark window card that lands on a word: a screenshot, a logo, a number,
 * a few lines of text. `at` is the frame of the word it lands on.
 * `top` defaults to just under the safe top edge; never put it over the face.
 */
export const PopCard: React.FC<{
  at: number;
  until?: number;
  title?: string;
  /** image under videos/, e.g. "<slug>/assets/n8n.png" */
  image?: string;
  /** big number or short line, e.g. "97.8%" */
  big?: string;
  lines?: string[];
  top?: number;
  sound?: SoundCue;
}> = ({ at, until, title, image, big, lines, top = SAFE.top + 20, sound }) => {
  const frame = useCurrentFrame();
  const s = useStyle();
  const p = presence(frame, at, until);
  if (frame < at) return <Sfx at={at} cue={sound} />;

  return (
    <>
      <div
        style={{
          position: "absolute",
          left: (1080 - s.card.width) / 2,
          width: s.card.width,
          top,
          opacity: p,
          translate: `0px ${(1 - p) * MOVE.rise}px`,
          scale: interpolate(p, [0, 1], [MOVE.scaleFrom, 1]),
          background: COLOR.card,
          border: `2px solid ${COLOR.cardLine}`,
          borderRadius: s.card.radius,
          boxShadow: "0 24px 60px rgba(0,0,0,0.35)",
          overflow: "hidden",
          color: COLOR.cardText,
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 12,
            padding: "20px 26px",
            borderBottom: `2px solid ${COLOR.cardLine}`,
          }}
        >
          {COLOR.dots.map((d) => (
            <div key={d} style={{ width: 16, height: 16, borderRadius: 8, background: d }} />
          ))}
          {title ? (
            <div
              style={{
                marginLeft: 14,
                fontFamily: FONTS.mono,
                fontWeight: 500,
                fontSize: s.card.titleSize,
                color: COLOR.muted,
              }}
            >
              {title}
            </div>
          ) : null}
        </div>
        {image ? <Img src={staticFile(image)} style={{ display: "block", width: "100%" }} /> : null}
        {big ? (
          <div
            style={{
              padding: "36px 40px 8px",
              fontFamily: FONTS.sans,
              fontWeight: 800,
              fontSize: 150,
              letterSpacing: "-0.04em",
              lineHeight: 1,
              color: COLOR.white,
            }}
          >
            {big}
          </div>
        ) : null}
        {lines?.length ? (
          <div style={{ padding: "22px 40px 34px", fontFamily: FONTS.mono, fontSize: s.card.bodySize, lineHeight: 1.5 }}>
            {lines.map((l, i) => (
              <div key={i}>
                <span style={{ color: COLOR.accent }}>›</span> {l}
              </div>
            ))}
          </div>
        ) : null}
      </div>
      <Sfx at={at} cue={sound} />
    </>
  );
};
