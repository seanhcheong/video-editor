import React from "react";
import { interpolate, useCurrentFrame } from "remotion";
import { Sfx, SoundCue } from "./Sfx";
import { FONTS, presence, useStyle } from "./Style";
import { COLOR, SAFE } from "./tokens";

/**
 * The hook in the first second. Desk: a black rounded panel with a white
 * headline and a small line under it. Split: a big headline, with `punch`
 * set in serif italic caps.
 */
export const HookTitle: React.FC<{
  at?: number;
  until?: number;
  title: string;
  sub?: string;
  /** desk: show a small accent dot before the last word of `sub` */
  dot?: boolean;
  /** split: the punch line under the title */
  punch?: string;
  sound?: SoundCue;
}> = ({ at = 0, until, title, sub, dot, punch, sound }) => {
  const frame = useCurrentFrame();
  const s = useStyle();
  const h = s.hook;
  const p = presence(frame, at, until);

  if (s.name === "split") {
    return (
      <>
        <div
          style={{
            position: "absolute",
            top: h.y,
            left: SAFE.side,
            right: SAFE.side,
            textAlign: "center",
            opacity: p,
            scale: interpolate(p, [0, 1], [0.92, 1]),
            color: COLOR.ink,
          }}
        >
          <div style={{ fontFamily: FONTS.sans, fontWeight: 800, fontSize: h.size, letterSpacing: "-0.04em", lineHeight: 1 }}>
            {title}
          </div>
          {punch ? (
            <div
              style={{
                fontFamily: FONTS.serif,
                fontStyle: "italic",
                fontSize: h.size * 1.2,
                textTransform: "uppercase",
                lineHeight: 1,
                marginTop: 6,
              }}
            >
              {punch}
            </div>
          ) : null}
        </div>
        <Sfx at={at} cue={sound} />
      </>
    );
  }

  const words = sub?.split(" ") ?? [];
  const last = words.pop();
  return (
    <>
      <div style={{ position: "absolute", top: h.y, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            background: COLOR.ink,
            borderRadius: h.radius,
            padding: `${h.padY}px ${h.padX}px`,
            textAlign: "center",
            color: COLOR.white,
            opacity: p,
            translate: `0px ${(1 - p) * -20}px`,
            scale: interpolate(p, [0, 1], [0.94, 1]),
            maxWidth: 1080 - SAFE.side * 2,
          }}
        >
          <div style={{ fontFamily: FONTS.sans, fontWeight: 700, fontSize: h.size, letterSpacing: "-0.035em", lineHeight: 1.02 }}>
            {title}
          </div>
          {sub ? (
            <div style={{ fontFamily: FONTS.sans, fontWeight: 500, fontSize: h.subSize, marginTop: 8, letterSpacing: "-0.01em" }}>
              {words.join(" ")}{" "}
              {dot ? (
                <span
                  style={{
                    display: "inline-block",
                    width: 14,
                    height: 14,
                    borderRadius: 7,
                    background: COLOR.accent,
                    marginRight: 8,
                    translate: "0px -4px",
                  }}
                />
              ) : null}
              {last}
            </div>
          ) : null}
        </div>
      </div>
      <Sfx at={at} cue={sound} />
    </>
  );
};
