// Starter edit: footage, cuts and captions. Claude copies this to
// videos/<slug>/edit/Video.tsx and builds the video from there.
import React from "react";
import { Video as Footage } from "@remotion/media";
import { AbsoluteFill, Sequence, staticFile } from "remotion";
import { Captions, CANVAS, Word } from "../../../src/style";
import transcript from "../audio/transcript.json";

const SLUG = "REPLACE-WITH-SLUG";
const SRC = staticFile(`${SLUG}/footage/source.mp4`);
const words = transcript.words as Word[];
const fps = CANVAS.fps;

// [start, end] in footage seconds: the parts to keep (from audio/cuts.json).
const CUTS: [number, number][] = [[0, transcript.duration]];

const SEGS = (() => {
  let at = 0;
  return CUTS.map(([a, b]) => {
    const dur = Math.round(b * fps) - Math.round(a * fps);
    const seg = { trim: a, trimFrame: Math.round(a * fps), at, dur };
    at += dur;
    return seg;
  });
})();

export const DURATION = SEGS.reduce((n, s) => n + s.dur, 0);

export const Video: React.FC = () => (
  <AbsoluteFill style={{ backgroundColor: "black" }}>
    {SEGS.map((s, i) => (
      <Sequence key={i} from={s.at} durationInFrames={s.dur}>
        <Footage src={SRC} trimBefore={s.trimFrame} style={{ width: "100%", height: "100%", objectFit: "cover" }} />
        <Captions words={words} from={s.trim} />
      </Sequence>
    ))}
  </AbsoluteFill>
);
