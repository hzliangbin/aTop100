import { Composition } from "remotion";
import { Top100Video } from "./Top100Video";

export const RemotionRoot = () => (
  <Composition
    id="Top100"
    component={Top100Video}
    durationInFrames={1800}
    fps={30}
    width={1080}
    height={1920}
  />
);
