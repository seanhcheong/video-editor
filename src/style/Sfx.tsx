import React from "react";
import { Audio } from "@remotion/media";
import { Sequence, staticFile } from "remotion";
import { SFX_VOLUME } from "./tokens";

export type SoundCue = {
  /** path under videos/, e.g. "<slug>/audio/sfx/whoosh.wav" */
  src: string;
  level?: keyof typeof SFX_VOLUME;
  /** frames relative to the component's own start (usually 0: on the move) */
  offset?: number;
};

/**
 * Plays a sound effect at frame `at`. Components call this with the same
 * frame they animate on, so picture and sound can't drift apart.
 */
export const Sfx: React.FC<{ at: number; cue?: SoundCue }> = ({ at, cue }) => {
  if (!cue) return null;
  return (
    <Sequence from={at + (cue.offset ?? 0)} layout="none" name={`sfx ${cue.src.split("/").pop()}`}>
      <Audio src={staticFile(cue.src)} volume={SFX_VOLUME[cue.level ?? "normal"]} />
    </Sequence>
  );
};
