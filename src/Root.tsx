import { CANVAS } from "./style";

// One <Composition> per video, its slug as the id, its component from
// videos/<slug>/edit/Video.tsx. Newest at the top. Example:
//   import { Video as MyReel, DURATION as MyReelDuration } from "../videos/2026-01-01-my-reel/edit/Video";
//   <Composition id="2026-01-01-my-reel" component={MyReel} durationInFrames={MyReelDuration}
//     fps={CANVAS.fps} width={CANVAS.width} height={CANVAS.height} />
export const RemotionRoot: React.FC = () => {
  void CANVAS;
  return <></>;
};
