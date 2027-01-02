import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const root = path.resolve(import.meta.dirname);
const read = (relative: string) =>
  readFileSync(path.join(root, relative), "utf8");

const home = read("pages/Home.tsx");
const research = read("components/ResearchSections.tsx");
const technology = read("pages/TechnologyPage.tsx");
// Dated engineering stages moved from /technology to the engineering log.
const engineeringLog = read("pages/EngineeringLogPage.tsx");
const ladder = read("components/EvidenceLadder.tsx");
const css = read("editorial-update.css");

describe("October evidence and infrastructure claim boundaries", () => {
  it("surfaces one bounded evidence ladder without treating classes as universal proof", () => {
    for (const label of [
      "FORMAL OR MODEL-BASED",
      "SYNTHETIC OR REPLAY",
      "PHYSICAL VALIDATION PENDING",
      "FIELD EVIDENCE NOT ESTABLISHED",
    ]) {
      expect(ladder).toContain(label);
    }
    expect(ladder).toContain("different kinds of evidence, not a single score");
    expect(research).toContain("<EvidenceLadder />");
    expect(home).toContain('id="evidence-frontier"');
    expect(read("pages/ResearchTopicPage.tsx")).toContain("evidence-standards");
  });

  it("names both physical proposals and makes unrun status explicit", () => {
    expect(research).toContain('id="physical-validation"');
    expect(research).toContain("JCEE-MMC-P0.1");
    expect(research).toContain("JCEE-QBIO-P0.1");
    expect(research.match(/PHYSICAL_NOT_RUN/g)?.length).toBe(2);
    expect(research).toContain("PRE-EXECUTION QUALIFIED");
    expect(research).toContain("PRE-BIOLOGY QUALIFICATION");
    expect(research).toContain("not physical findings");
    expect(research).toContain("WHAT IT WOULD NOT PROVE");
    expect(research).toContain("a rescheduled feasibility discussion is not");
    expect(research).not.toContain("UT Southwestern");
    expect(read("pages/ResearchTopicPage.tsx")).toContain("physical-experiments");
  });

  it("publishes frozen P0, bounded P1/P2, and held P3 without a blanket mandate claim", () => {
    expect(technology).toContain('id="infrastructure-build"');
    expect(engineeringLog).toContain('id="infrastructure-build"');
    for (const stage of [
      "P0 / UNIFIED CONTRACT",
      "P1 / GOLDEN EXECUTION PATH",
      "P2 / HOSTILE CONFORMANCE",
      "P3 / HETEROGENEOUS ADAPTERS",
    ]) {
      expect(engineeringLog).toContain(stage);
    }
    // Public badges now use the site-wide four-level taxonomy.
    // Preserve the original P0/P1/P2/P3 scope and explicit P3 hold.
    expect(engineeringLog).toContain('className="infra-stage__status">DEFINED</span>');
    expect(engineeringLog.match(/>TESTED — BOUNDED<\/span>/g)?.length).toBe(2);
    expect(engineeringLog).toContain('className="infra-stage__status infra-stage__status--hold">HOLD / NOT QUALIFIED</span>');
    expect(engineeringLog).toContain("A frozen contract is not proof of full system integration.");
    expect(engineeringLog).toContain("not customer production qualification.");
    expect(engineeringLog).toContain("do not establish universal safety or independent certification.");
    expect(engineeringLog).toContain("No provider");
    expect(engineeringLog).toContain("blanket mandate compliance");
    expect(engineeringLog).toContain("assessed separately for each deployment");
    expect(home).toContain('href="/registry"');
  });

  it("preserves the commercial buyer journey and responsive mobile evidence panels", () => {
    expect(read("components/ProductOverview.tsx")).toContain('id="engage"');
    const offer = home.indexOf('id="workspace"');
    const evidence = home.indexOf('id="evidence-frontier"');
    expect(offer).toBeGreaterThan(-1);
    expect(evidence).toBeGreaterThan(offer);
    expect(home.replace(/\s+/g, " ")).toContain("Integrations require testing for the agreed workflow before production use.");
    expect(css).toContain("@media (max-width: 700px)");
    expect(css).toContain(".physical-program-grid");
    expect(css).toContain(".infra-stage-grid");
    expect(css).toContain("scroll-margin-top: 100px");
  });

  // Fragment behavior is exercised in scripts/fragment-navigation-check.mjs.
});
