import React, { useMemo } from "react";
import { AbsoluteFill, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { CAPTION, COLOR, DUR, EASE, FONT, SAFE } from "./tokens";

/** One word from videos/<slug>/audio/transcript.json, in the footage's own time (s). */
export type Word = { word: string; start: number; end: number };

const clean = (w: string) => w.toLowerCase().replace(/[^\p{L}\p{N}']/gu, "");

/**
 * Word-timed captions for one cut. Put it inside the cut's <Sequence>, next to its footage.
 * `from` = footage time (s) where the sequence starts (the cut's trim point).
 * `emphasize` = words to show in the accent colour.
 */
export const Captions: React.FC<{ words: Word[]; from: number; emphasize?: string[] }> = ({ words, from, emphasize = [] }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = from + frame / fps;
  const emph = useMemo(() => new Set(emphasize.map(clean)), [emphasize]);

  const phrases = useMemo(() => {
    const out: Word[][] = [];
    let cur: Word[] = [];
    for (const w of words) {
      const prev = cur[cur.length - 1];
      const chars = cur.map((x) => x.word).join(" ").length + w.word.length + 1;
      if (prev && (w.start - prev.end > CAPTION.breakGap || cur.length >= CAPTION.maxWords || chars > CAPTION.maxChars || /[.!?,;:]$/.test(prev.word))) {
        out.push(cur);
        cur = [];
      }
      cur.push(w);
    }
    if (cur.length) out.push(cur);
    return out.map((p, i) => ({ words: p, start: p[0].start, end: Math.min(out[i + 1]?.[0].start ?? Infinity, p[p.length - 1].end + 0.4) }));
  }, [words]);

  const phrase = phrases.find((p) => t >= p.start && t < p.end);
  if (!phrase) return null;
  const p = interpolate((t - phrase.start) * fps, [0, DUR.enter], [0, 1], { easing: EASE.in, extrapolateLeft: "clamp", extrapolateRight: "clamp" });

  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          left: SAFE.side,
          right: SAFE.side,
          top: CAPTION.y,
          translate: `0px calc(-50% + ${(1 - p) * 12}px)`,
          opacity: p,
          textAlign: "center",
          fontFamily: FONT.sans,
          fontWeight: FONT.weight,
          fontSize: CAPTION.size,
          lineHeight: 1.1,
          textShadow: CAPTION.shadow,
        }}
      >
        {phrase.words.map((w, i) => (
          <span key={`${w.start}-${i}`} style={{ marginRight: "0.24em", color: t < w.start ? COLOR.upcoming : emph.has(clean(w.word)) ? COLOR.accent : COLOR.text }}>
            {w.word}
          </span>
        ))}
      </div>
    </AbsoluteFill>
  );
};
