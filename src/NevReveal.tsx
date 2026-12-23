import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
} from "remotion";
import rawData from "./data/nev_ranking.json";
import { NevOutro } from "./components/NevOutro";
import { NevRevealBoard } from "./components/NevRevealBoard";
import { NevTitleCard } from "./components/NevTitleCard";
import { FONT, theme } from "./theme";
import {
  BOARD_START_FRAME,
  INTRO_FRAMES,
  OUTRO_FRAMES,
  PAGE_OVERLAP,
  TOTAL_FRAMES,
  boardPhaseFrames,
} from "./nev/revealTimeline";
import type { NevRankingData } from "./nev/types";

const data = rawData as NevRankingData;
const boardFrames = boardPhaseFrames(data.count);

export const NevReveal = () => (
  <AbsoluteFill style={{ backgroundColor: theme.bg, fontFamily: FONT }}>
    <Sequence durationInFrames={INTRO_FRAMES}>
      <NevTitleCard data={data} />
    </Sequence>

    <Sequence
      from={BOARD_START_FRAME}
      durationInFrames={boardFrames + PAGE_OVERLAP}
    >
      <NevRevealBoard data={data} pageFrames={boardFrames} />
    </Sequence>

    <Sequence
      from={BOARD_START_FRAME + boardFrames}
      durationInFrames={OUTRO_FRAMES + PAGE_OVERLAP}
    >
      <NevOutro data={data} />
    </Sequence>

    <Audio
      src={staticFile("sky_high.mp3")}
      startFrom={17 * 30}
      volume={(frame) =>
        interpolate(
          frame,
          [0, 30, TOTAL_FRAMES - 60, TOTAL_FRAMES],
          [0, 0.15, 0.15, 0],
          {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          },
        )
      }
    />
  </AbsoluteFill>
);
