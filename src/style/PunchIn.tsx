import React from "react";
import { AbsoluteFill, interpolate, useCurrentFrame } from "remotion";
import { Sfx, SoundCue } from "./Sfx";
import { DUR, EASE, ZOOM } from "./tokens";

/**
 * Punch-in zoom on whatever it wraps (usually the footage of one cut).
 * Snaps in at `at`, holds, and snaps back at `until` (or stays in).
 * `focus`: the point to zoom towards, in % of the frame (usually the face).
 */
export const PunchIn: React.FC<{
  at: number;
  until?: number;
  size?: keyof typeof ZOOM;
  focus?: { x: number; y: number };
  sound?: SoundCue;
  children: React.ReactNode;
}> = ({ at, until, size = "punch", focus = { x: 50, y: 40 }, sound, children }) => {
  const frame = useCurrentFrame();
  const target = ZOOM[size];
  const zIn = interpolate(frame, [at, at + DUR.zoom], [1, target], {
    easing: EASE.zoom,
    extrapolateLeft: "clamp",
    extrapolateRight: "clamp",
  });
  const scale =
    until === undefined
      ? zIn
      : Math.min(
          zIn,
          interpolate(frame, [until - DUR.zoom, until], [target, 1], {
            easing: EASE.zoom,
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          }),
        );
  return (
    <AbsoluteFill>
      <AbsoluteFill style={{ scale, transformOrigin: `${focus.x}% ${focus.y}%` }}>{children}</AbsoluteFill>
      <Sfx at={at} cue={sound} />
    </AbsoluteFill>
  );
};
