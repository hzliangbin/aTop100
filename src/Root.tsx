import { Composition } from "remotion";
import { ProvinceRace } from "./ProvinceRace";
import { Top100Video } from "./Top100Video";
import { TOTAL_FRAMES } from "./timeline";
import { TOTAL_FRAMES as PROVINCE_TOTAL_FRAMES } from "./province/timeline";

export const RemotionRoot = () => (
  <>
    <Composition
      id="Top100"
      component={Top100Video}
      durationInFrames={TOTAL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="ProvinceRace"
      component={ProvinceRace}
      durationInFrames={PROVINCE_TOTAL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
