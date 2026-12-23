import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import {
  NevRevealRows,
  REVEAL_COLUMNS,
} from "../src/components/NevRevealBoard";
import type { RevealRow } from "../src/nev/revealRows";

const row = (over: Partial<RevealRow>): RevealRow => ({
  rank: 4,
  province: "河北",
  rate: 48.8,
  nevWan: 28.1,
  totalWan: 57.6,
  position: 0,
  appear: 1,
  boost: 0,
  zIndex: 1,
  ...over,
});

describe("NevRevealRows", () => {
  it("shows rank, province, rate, bar and plates", () => {
    const html = renderToStaticMarkup(
      <NevRevealRows rows={[row({})]} maxRate={100} />,
    );
    expect(html).toContain("河北");
    expect(html).toContain("48.8%");
    expect(html).toContain("width:48.8%");
    expect(html).toContain("28.1 万辆");
    expect(html).toContain("总上牌 57.6 万辆");
  });

  it("positions each row by slot and stacks the newest on top", () => {
    const html = renderToStaticMarkup(
      <NevRevealRows
        rows={[
          row({ position: 2, zIndex: 1 }),
          row({ rank: 3, position: 1, zIndex: 2 }),
        ]}
        maxRate={100}
      />,
    );
    expect(html).toContain("translateY(212px)");
    expect(html).toContain("z-index:1");
    expect(html).toContain("z-index:2");
  });

  it("enlarges the province and rate text and hides the plates while boosted", () => {
    const boosted = renderToStaticMarkup(
      <NevRevealRows rows={[row({ boost: 1, zIndex: 2 })]} maxRate={100} />,
    );
    expect(boosted).toContain("scale(1.68)");
    expect(boosted).toContain("scale(1.45)");
    expect(boosted).toContain("background-color:rgba(11, 14, 20, 1)");
    expect(boosted.match(/opacity:0/g)?.length).toBeGreaterThanOrEqual(2);
  });

  it("covers the row beneath as soon as the boost starts", () => {
    const html = renderToStaticMarkup(
      <NevRevealRows rows={[row({ boost: 0.49 })]} maxRate={100} />,
    );
    expect(html).toContain("background-color:rgba(11, 14, 20, 0.98)");
  });

  it("keeps top three gold once settled", () => {
    const first = renderToStaticMarkup(
      <NevRevealRows
        rows={[row({ rank: 1, province: "海南", rate: 72.5 })]}
        maxRate={100}
      />,
    );
    expect(first).toContain("rgba(245, 196, 81, 1)");
    const fourth = renderToStaticMarkup(
      <NevRevealRows rows={[row({})]} maxRate={100} />,
    );
    expect(fourth).toContain("rgba(242, 244, 248, 1)");
    expect(fourth).not.toContain("rgba(245, 196, 81, 1)");
  });

  it("leaves room for 3-character province names at full boost", () => {
    const provinceColumn = Number.parseFloat(REVEAL_COLUMNS.split(" ")[1]);
    expect(provinceColumn).toBeGreaterThanOrEqual(240);
  });

  it("renders nothing for an empty row list", () => {
    const html = renderToStaticMarkup(
      <NevRevealRows rows={[]} maxRate={100} />,
    );
    expect(html).not.toContain("translateY");
    expect(html).toContain("height:1272px");
  });
});
