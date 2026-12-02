import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import trace from "./content/artleReplay.json";

const read = (name: string) => readFileSync(new URL(name, import.meta.url), "utf8");
describe("ARTLE Minds research experience", () => {
  it("registers the research route and preserves archive and Evidence Engine boundaries", () => {
    const app = read("./App.tsx");
    const footer = read("./components/BrandFooter.tsx");
    const sitemap = read("../public/sitemap.xml");
    expect(app).toContain('<Route path="/research/artle-minds" component={ArtleMindsPage}');
    expect(app).toContain('<Route path="/experiences/signal-forge"');
    expect(footer).not.toContain("/experiences/signal-forge");
    expect(footer).toContain("/research/artle-minds");
    expect(footer).toContain("/experiences/evidence-engine");
    expect(sitemap).toContain("/research/artle-minds");
    expect(sitemap).not.toContain("/experiences/signal-forge");
  });

  it("preserves ordered observed samples through the scored endpoint", () => {
    expect(trace.anchors.map(i => trace.points[i][0])).toEqual([0.001,3.5,3.798,5.5,6.099,8.5]);
    expect(trace.points.every((point, i) => i === 0 || point[0] > trace.points[i-1][0])).toBe(true);
    expect(trace.result).toEqual({placementMm:.249,replayMm:.253,supportN:.179,releaseS:6.099,massG:20,friction:.4});
  });

  it("labels evidence hidden as a teaching view and scope as simulation only", () => {
    const page = read("./pages/ArtleMindsPage.tsx");
    expect(page).toContain("Placement unresolved from this view");
    expect(page).toContain("This is not a second experiment");
    expect(page).toContain("does not establish hardware performance");
    expect(page).toContain("don’t establish a feedback advantage");
  });
});
