import React from "react";
import { AbsoluteFill } from "remotion";
import { SPLIT_LAYOUT } from "./tokens";

/**
 * Split preset layout: paper background, `top` content (cards, screenshots,
 * captions) above, `face` (the footage) in a rounded frame that bleeds off
 * the bottom. Give the footage an objectPosition that puts the face near the
 * top of this frame, so it stays clear of the app's bottom UI (y < 1248).
 */
export const SplitLayout: React.FC<{
  face: React.ReactNode;
  children?: React.ReactNode;
}> = ({ face, children }) => {
  const f = SPLIT_LAYOUT.face;
  return (
    <AbsoluteFill style={{ background: SPLIT_LAYOUT.background }}>
      <div
        style={{
          position: "absolute",
          top: f.top,
          left: f.side,
          right: f.side,
          bottom: -f.radius,
          borderRadius: f.radius,
          overflow: "hidden",
        }}
      >
        {face}
      </div>
      {children}
    </AbsoluteFill>
  );
};
