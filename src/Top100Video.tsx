import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
} from "remotion";
import rawData from "./data/top100.json";
import { Outro } from "./components/Outro";
import { RankPage } from "./components/RankPage";
import { TitleCard } from "./components/TitleCard";
import { FONT, theme } from "./theme";
import {
  INTRO_FRAMES,
  OUTRO_FRAMES,
  PAGE_OVERLAP,
  pageDuration,
  pageStartFrame,
} from "./timeline";
import type { Top100Data } from "./types";

const data = rawData as Top100Data;
const globalMaxAmount = Math.max(
  ...data.pages.flatMap((p) => p.stocks.map((s) => s.amount)),
);

export const Top100Video = () => (
  <AbsoluteFill style={{ backgroundColor: theme.bg, fontFamily: FONT }}>
    <Sequence durationInFrames={INTRO_FRAMES}>
      <TitleCard data={data} />
    </Sequence>

    {data.pages.map((page, index) => (
      <Sequence
        key={page.rangeLabel}
        from={pageStartFrame(index) - PAGE_OVERLAP}
        durationInFrames={pageDuration(index) + PAGE_OVERLAP}
      >
        <RankPage
          page={page}
          date={data.date}
          globalMaxAmount={globalMaxAmount}
          pageFrames={pageDuration(index)}
          slowReveal={index >= 8}
        />
      </Sequence>
    ))}

    <Sequence
      from={pageStartFrame(data.pages.length) - PAGE_OVERLAP}
      durationInFrames={OUTRO_FRAMES + PAGE_OVERLAP}
    >
      <Outro data={data} />
    </Sequence>

    <Audio
      src={staticFile("sky_high.mp3")}
      startFrom={17 * 30}
      volume={(frame) =>
        interpolate(frame, [0, 30, 1740, 1800], [0, 0.15, 0.15, 0], {
          extrapolateLeft: "clamp",
          extrapolateRight: "clamp",
        })
      }
    />
  </AbsoluteFill>
);
