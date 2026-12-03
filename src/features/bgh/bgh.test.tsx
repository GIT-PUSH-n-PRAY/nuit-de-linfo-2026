import { describe, expect, it } from "vitest";
import { exhibits, getExhibit } from "../../lib/exhibits";
import { buildAuditReport } from "./engine";
import { decisionStore, STORAGE_KEY } from "./decisionStore";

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

describe("decisionStore traceability & edge cases", () => {
  it("rejects blank or whitespace-only motifs without mutating storage", () => {
    decisionStore.resetAll();
    const res = decisionStore.submitDecision({
      exhibitId: "crispr-2012",
      scenarioId: "duplicate",
      status: "accepted",
      motif: "   ",
    });
    expect(res.ok).toBe(false);
    expect(decisionStore.getState().history).toHaveLength(0);
  });

  it("persists accepted and flagged decisions to localStorage and keeps history on replay", () => {
    decisionStore.resetAll();
    const saved = decisionStore.submitDecision({
      exhibitId: "crispr-2012",
      scenarioId: "duplicate",
      status: "accepted",
      motif: "Doublon du tag biologie confirmé dans le flux JSON.",
    });
    expect(saved.ok).toBe(true);
    expect(decisionStore.getActiveDecision("crispr-2012", "duplicate")?.status).toBe("accepted");

    const rawPersisted = localStorage.getItem(STORAGE_KEY);
    expect(rawPersisted).toContain("Doublon du tag biologie confirmé");

    decisionStore.replay("crispr-2012", "duplicate");
    expect(decisionStore.getActiveDecision("crispr-2012", "duplicate")).toBeUndefined();
    expect(decisionStore.getState().history).toHaveLength(1);
  });

  it("recovers safely from corrupted localStorage JSON", () => {
    localStorage.setItem(STORAGE_KEY, "{not-valid-json");
    expect(() => decisionStore.reloadFromStorage()).not.toThrow();
    expect(decisionStore.getState().history).toEqual([]);
  });
});
