import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { exhibits, getExhibit } from "../../lib/exhibits";
import { renderRoute } from "../../test/render";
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

describe("Exhibit integration (/expo/crispr-2012)", () => {
  beforeEach(() => {
    decisionStore.resetAll();
  });

  it("inspects sources, replays anomaly, updates live recommendations on accept, and keeps audit log on replay/flag", async () => {
    const { user } = renderRoute("/expo/crispr-2012");

    expect(
      await screen.findByRole("heading", { level: 1, name: /CRISPR-Cas9/i }),
    ).toBeInTheDocument();

    const relatedSection = screen.getByRole("region", { name: /Dans la même veine/i });
    const initialCards = within(relatedSection).getAllByRole("heading", { level: 3 });
    expect(initialCards.map((h) => h.textContent)).toEqual([
      "Les vaccins à ARN messager",
      "L'enzyme qui mange le plastique",
      "Le premier rein imprimé",
    ]);

    // Open control panel
    const toggleBtn = screen.getByRole("button", {
      name: /Contrôler la fiabilité|Inspecter les preuves/i,
    });
    await user.click(toggleBtn);

    //Calculation rule & source evidence visible
    expect(screen.getByText(/Score\(A, B\) = \+2/i)).toBeInTheDocument();

    // Validation: empty motif rejected with alert
    await user.click(
      screen.getByRole("button", { name: /Accepter la correction proposée/i }),
    );
    expect(
      screen.getByRole("alert"),
    ).toHaveTextContent(/Veuillez saisir un motif/i);

    // Enter motif and accept correction
    const motifInput = screen.getByLabelText(/Motif de votre décision/i);
    await user.type(
      motifInput,
      "Doublon du tag biologie confirmé sur l'archive 2018",
    );
    await user.click(
      screen.getByRole("button", { name: /Accepter la correction proposée/i }),
    );

    // Live "Dans la même veine" list reorders immediately!
    const correctedCards = within(relatedSection).getAllByRole("heading", { level: 3 });
    expect(correctedCards.map((h) => h.textContent)).toEqual([
      "Les vaccins à ARN messager",
      "Le premier rein imprimé",
      "L'enzyme qui mange le plastique",
    ]);
    expect(
      screen.getAllByText(/Doublon du tag biologie confirmé sur l'archive 2018/i).length,
    ).toBeGreaterThanOrEqual(1);

    // Replay case and leave anomaly to verify ("À vérifier")
    await user.click(screen.getByRole("button", { name: /Rejouer le cas/i }));
    const motifInputAfterReplay = screen.getByLabelText(/Motif de votre décision/i);
    await user.clear(motifInputAfterReplay);
    await user.type(
      motifInputAfterReplay,
      "À faire valider par le conservateur de la salle Santé",
    );
    await user.click(
      screen.getByRole("button", { name: /Laisser l'anomalie à vérifier/i }),
    );

    // Initial ranking returns with "À vérifier" badge, and both decisions stay in audit trail
    const flaggedCards = within(relatedSection).getAllByRole("heading", { level: 3 });
    expect(flaggedCards[1]!.textContent).toBe("L'enzyme qui mange le plastique");
    expect(
      within(relatedSection).getByText(/Anomalie à vérifier/i),
    ).toBeInTheDocument();
    expect(
      screen.getAllByText(/À faire valider par le conservateur/i).length,
    ).toBeGreaterThanOrEqual(1);
    expect(decisionStore.getState().history).toHaveLength(2);
  });
});

describe("Dedicated /data-detective console & accessibility", () => {
  beforeEach(() => {
    decisionStore.resetAll();
  });

  it("renders /data-detective, lists global audit history, supports demo reset, and passes axe", async () => {
    decisionStore.submitDecision({
      exhibitId: "crispr-2012",
      scenarioId: "duplicate",
      status: "accepted",
      motif: "Audit initial validé par l'équipe BGH.",
    });

    const { container, user } = renderRoute("/data-detective");

    expect(
      await screen.findByRole("heading", { level: 1, name: /Data Detective/i }),
    ).toBeInTheDocument();

    expect(
      screen.getAllByText(/Audit initial validé par l'équipe BGH/i).length,
    ).toBeGreaterThanOrEqual(1);

    const axe = await import("axe-core");
    const results = await axe.default.run(container);
    expect(results.violations).toEqual([]);

    await user.click(screen.getByRole("button", { name: /Réinitialiser la démo/i }));
    expect(decisionStore.getState().history).toHaveLength(0);
  });

  it("passes axe accessibility checks on /expo/crispr-2012 with Data Detective expanded", async () => {
    const { container } = renderRoute("/expo/crispr-2012#data-detective");
    expect(
      await screen.findByRole("heading", { level: 1, name: /CRISPR-Cas9/i }),
    ).toBeInTheDocument();
    expect(screen.getByText(/Score\(A, B\) = \+2/i)).toBeInTheDocument();

    const axe = await import("axe-core");
    const results = await axe.default.run(container);
    expect(results.violations).toEqual([]);
  });
});

describe("Final review regression guards", () => {
  beforeEach(() => {
    decisionStore.resetAll();
  });

  it("rejects schema-mismatched localStorage payload with unparseable createdAt date", () => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        scenariosByExhibit: {},
        activeByKey: {},
        history: [
          {
            id: "bad-date-1",
            exhibitId: "crispr-2012",
            exhibitTitle: "CRISPR-Cas9",
            scenarioId: "duplicate",
            scenarioTitle: "Doublon",
            status: "accepted",
            motif: "Test",
            createdAt: "not-a-valid-date",
            initialSummary: "avant",
            correctedSummary: "apres",
          },
        ],
      }),
    );

    decisionStore.reloadFromStorage();
    expect(decisionStore.getState().history).toEqual([]);
  });

  it("auto-expands DataDetectivePanel when clicking RelatedTrustBadge on /expo/crispr-2012", async () => {
    const { user } = renderRoute("/expo/crispr-2012");
    expect(
      await screen.findByRole("heading", { level: 1, name: /CRISPR-Cas9/i }),
    ).toBeInTheDocument();

    expect(screen.queryByText(/Score\(A, B\) = \+2/i)).not.toBeInTheDocument();

    await user.click(
      screen.getByRole("link", { name: /Anomalie détectée — Peut-on s'y fier/i }),
    );

    expect(screen.getByText(/Score\(A, B\) = \+2/i)).toBeInTheDocument();
  });
});
