import {
  AbsoluteFill,
  Audio,
  Sequence,
  interpolate,
  staticFile,
  useCurrentFrame,
} from "remotion";
import rawData from "./data/province_race.json";
import { ProvinceTileMap } from "./components/ProvinceTileMap";
import { RaceBars } from "./components/RaceBars";
import { RaceIntro } from "./components/RaceIntro";
import { RaceOutroBand } from "./components/RaceOutroBand";
import {
  FRAMES_PER_YEAR,
  INTRO_FRAMES,
  LAST_YEAR,
  OUTRO_FRAMES,
  RACE_FRAMES,
  rankProvinces,
  yearAt,
} from "./province/timeline";
import type { ProvinceRaceData } from "./province/types";
import { FONT, MONO_FONT, SAFE, theme } from "./theme";

const data = rawData as ProvinceRaceData;

const EVENTS: Record<number, string> = {
  1990: "上交所开业",
  1991: "深交所开业",
  2004: "中小板设立",
  2009: "创业板开板",
  2019: "科创板开板",
  2021: "北交所开市",
};

export const ProvinceRace = () => {
  const frame = useCurrentFrame();
  const raceFrame = Math.max(0, frame - INTRO_FRAMES);
  const year = yearAt(raceFrame);
  const yearIndex = year - data.firstYear;
  const yearData = data.years[yearIndex];
  const previousData = data.years[Math.max(0, yearIndex - 1)];
  const progress =
    year === LAST_YEAR && raceFrame >= RACE_FRAMES
      ? Math.min(1, (raceFrame - RACE_FRAMES) / 20)
      : Math.min(
          1,
          (raceFrame - yearIndex * FRAMES_PER_YEAR) / FRAMES_PER_YEAR,
        );
  const ranked = rankProvinces(yearData.counts, data.provinces);
  const maxCount = Math.max(...Object.values(yearData.counts));
  const progressPct = (Math.min(raceFrame, RACE_FRAMES) / RACE_FRAMES) * 100;
  const event = EVENTS[year];

  return (
    <AbsoluteFill style={{ backgroundColor: theme.bg, fontFamily: FONT }}>
      {frame < INTRO_FRAMES && <RaceIntro total={data.years[0].total} />}

      {frame >= INTRO_FRAMES && (
        <AbsoluteFill
          style={{
            paddingTop: SAFE.top,
            paddingBottom: SAFE.bottom,
            paddingLeft: SAFE.left,
            paddingRight: SAFE.right,
            display: "flex",
            flexDirection: "column",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "flex-end",
              justifyContent: "space-between",
            }}
          >
            <div
              style={{
                fontFamily: MONO_FONT,
                fontSize: 116,
                fontWeight: 800,
                lineHeight: 1,
                color: theme.gold,
              }}
            >
              {year}
            </div>
            <div style={{ textAlign: "right", paddingBottom: 6 }}>
              <div style={{ fontSize: 24, color: theme.muted }}>
                A股上市公司数量 · 省份排位赛
              </div>
              <div
                style={{
                  marginTop: 8,
                  fontSize: 32,
                  fontWeight: 600,
                  color: theme.text,
                }}
              >
                全国在上市 {yearData.total} 家
              </div>
            </div>
          </div>

          <div
            style={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              justifyContent: "center",
            }}
          >
            <RaceBars
              ranked={ranked}
              current={yearData.counts}
              previous={previousData.counts}
              maxCount={maxCount}
              progress={progress}
            />
            <div
              style={{
                height: 40,
                marginTop: 10,
                fontSize: 24,
                letterSpacing: 1,
                color: theme.gold,
              }}
            >
              {event ? `${year} · ${event}` : ""}
            </div>
            <div style={{ marginBottom: 40 }}>
              <ProvinceTileMap counts={yearData.counts} />
            </div>
          </div>

          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 14,
              height: 30,
            }}
          >
            <span
              style={{
                fontFamily: MONO_FONT,
                fontSize: 20,
                color: theme.muted,
              }}
            >
              1990
            </span>
            <div
              style={{
                flex: 1,
                height: 6,
                backgroundColor: theme.bar,
                borderRadius: 3,
                overflow: "hidden",
              }}
            >
              <div
                style={{
                  width: `${progressPct}%`,
                  height: "100%",
                  backgroundColor: theme.gold,
                }}
              />
            </div>
            <span
              style={{
                fontFamily: MONO_FONT,
                fontSize: 20,
                color: theme.muted,
              }}
            >
              2026
            </span>
          </div>
        </AbsoluteFill>
      )}

      <Sequence
        from={INTRO_FRAMES + RACE_FRAMES}
        durationInFrames={OUTRO_FRAMES}
      >
        <RaceOutroBand year={data.years[data.years.length - 1]} asOf={data.asOf} />
      </Sequence>

      <Audio
        src={staticFile("sky_high.mp3")}
        startFrom={17 * 30}
        volume={(volumeFrame) =>
          interpolate(volumeFrame, [0, 30, 1740, 1800], [0, 0.15, 0.15, 0], {
            extrapolateLeft: "clamp",
            extrapolateRight: "clamp",
          })
        }
      />
    </AbsoluteFill>
  );
};
