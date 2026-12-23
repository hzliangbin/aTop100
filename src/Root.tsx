import { Composition } from "remotion";
import { MarketCapRace } from "./MarketCapRace";
import { NevRanking } from "./NevRanking";
import { NevReveal } from "./NevReveal";
import { ProvinceRace } from "./ProvinceRace";
import { Top100Cover } from "./Top100Cover";
import { Top100Video } from "./Top100Video";
import rawMarketCap from "./data/market_cap_race.json";
import { TOTAL_FRAMES } from "./timeline";
import { totalFrames as marketCapTotalFrames } from "./marketCap/timeline";
import { TOTAL_FRAMES as NEV_TOTAL_FRAMES } from "./nev/timeline";
import { TOTAL_FRAMES as NEV_REVEAL_TOTAL_FRAMES } from "./nev/revealTimeline";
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
      id="Top100Cover"
      component={Top100Cover}
      durationInFrames={1}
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
    <Composition
      id="MarketCapRace"
      component={MarketCapRace}
      durationInFrames={marketCapTotalFrames(rawMarketCap.months.length)}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="NevRanking"
      component={NevRanking}
      durationInFrames={NEV_TOTAL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
    <Composition
      id="NevReveal"
      component={NevReveal}
      durationInFrames={NEV_REVEAL_TOTAL_FRAMES}
      fps={30}
      width={1080}
      height={1920}
    />
  </>
);
