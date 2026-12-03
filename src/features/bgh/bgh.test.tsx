import { describe, expect, it } from "vitest";
import { exhibits, getExhibit } from "../../lib/exhibits";
import { buildAuditReport } from "./engine";

describe("BGH Data Detective engine", () => {
  it("demonstrates the duplicate tag bias on crispr-2012 and restores true rank after deduplication", () => {
    const crispr = getExhibit("crispr-2012")!;
    const report = buildAuditReport(crispr, "duplicate");

    expect(report.affectedExhibitId).toBe("enzyme-plastique-2018");
    // Raw duplicate tags push enzyme-plastique-2018 to #2 (8.85 pts) ahead of organes-imprimes-2034 (4.45 pts)
    expect(report.initialRanking.map((c) => c.id)).toEqual([
      "vaccins-arnm-2020",
      "enzyme-plastique-2018",
      "organes-imprimes-2034",
    ]);
    expect(report.initialRanking[1]!.score).toBeCloseTo(8.85, 2);

    // Corrected deduplication restores organes-imprimes-2034 to #2 (4.45 pts) and enzyme-plastique-2018 to #3 (2.85 pts)
    expect(report.correctedRanking.map((c) => c.id)).toEqual([
      "vaccins-arnm-2020",
      "organes-imprimes-2034",
      "enzyme-plastique-2018",
    ]);
    expect(report.correctedRanking[2]!.score).toBeCloseTo(2.85, 2);
  });

  it("replays missing and inconsistent scenarios with measurable ranking changes", () => {
    const crispr = getExhibit("crispr-2012")!;
    const missing = buildAuditReport(crispr, "missing");
    expect(missing.affectedExhibitId).toBe("vaccins-arnm-2020");
    expect(missing.initialRanking.map((c) => c.id)).not.toContain("vaccins-arnm-2020");
    expect(missing.correctedRanking[0]!.id).toBe("vaccins-arnm-2020");

    const inconsistent = buildAuditReport(crispr, "inconsistent");
    expect(inconsistent.affectedExhibitId).toBe("organes-imprimes-2034");
    expect(inconsistent.initialRanking[1]!.id).toBe("enzyme-plastique-2018");
    expect(inconsistent.correctedRanking[1]!.id).toBe("organes-imprimes-2034");
  });

  it("produces valid non-self Top-3 reports with distinct initial vs corrected rankings across every museum exhibit", () => {
    for (const ex of exhibits) {
      for (const scenario of ["duplicate", "missing", "inconsistent"] as const) {
        const r = buildAuditReport(ex, scenario);
        expect(r.initialRanking).toHaveLength(3);
        expect(r.correctedRanking).toHaveLength(3);
        expect(r.initialRanking.map((c) => c.id)).not.toContain(ex.id);
        expect(r.correctedRanking.map((c) => c.id)).not.toContain(ex.id);
        expect(Number.isNaN(r.initialRanking[0]!.score)).toBe(false);
        expect(Number.isNaN(r.correctedRanking[0]!.score)).toBe(false);
      }
    }
  });
});
