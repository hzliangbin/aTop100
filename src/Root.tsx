import { Composition } from "remotion";
import { Top100Video } from "./Top100Video";
import { TOTAL_FRAMES } from "./timeline";

export const RemotionRoot = () => (
  <Composition
    id="Top100"
    component={Top100Video}
    durationInFrames={TOTAL_FRAMES}
    fps={30}
    width={1080}
    height={1920}
  />
);
