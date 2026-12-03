import { screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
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

describe("AI custom stress-test perturbations (ai_custom)", () => {
  beforeEach(() => {
    decisionStore.resetAll();
  });

  it("applies an AI-generated CustomPerturbation in buildAuditReport and persists it in decisionStore", () => {
    const crispr = getExhibit("crispr-2012")!;
    const custom = {
      title: "Confusion OCR d'étiquette et salle inversée (Agent IA)",
      affectedExhibitId: "vaccins-arnm-2020",
      fieldLabel: "room & tags[] (OCR)",
      anomalySummary:
        "Lors de la numérisation 2046, la salle Santé a été transcrite 'societe' et les tags ont été tronqués à ['vaccin'].",
      rawRoom: "societe",
      rawTags: ["vaccin"],
      rawYear: 2020,
    };

    decisionStore.setCustomPerturbation("crispr-2012", custom);
    expect(decisionStore.getScenario("crispr-2012")).toBe("ai_custom");

    const report = buildAuditReport(crispr, "ai_custom", custom);
    expect(report.scenarioId).toBe("ai_custom");
    expect(report.affectedExhibitId).toBe("vaccins-arnm-2020");
    // Raw score drops from 10.80 to -0.20 (0 room + 0 shared tags - 8/40)
    const rawVaccin = report.initialAll.find((c) => c.id === "vaccins-arnm-2020")!;
    expect(rawVaccin.score).toBeCloseTo(-0.2, 2);
    expect(report.correctedRanking[0]!.id).toBe("vaccins-arnm-2020");
    expect(report.correctedRanking[0]!.score).toBeCloseTo(10.8, 2);
  });
});

describe("Agent Inspecteur BGH UI integration (Exhibit + Console)", () => {
  beforeEach(() => {
    decisionStore.resetAll();
  });

  it("runs autonomous Groq investigation, fills motif in 1 click, generates AI stress case, and answers auditor questions", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockImplementation(async (_url, init) => {
      const payload = JSON.parse(String(init?.body ?? "{}")) as { action?: string };
      if (payload.action === "investigate") {
        return new Response(
          JSON.stringify({
            provider: "groq",
            model: "openai/gpt-oss-120b",
            confidence: 97,
            severity: "critique",
            recommendedAction: "accepted",
            headline: "Triplon confirmé par vérification croisée",
            diagnostic: "L'enzyme plastique cumule +9 pts au lieu de +3 pts.",
            narrativeCrossCheck: "Le récit de 2018 relève bien de la salle Inventions.",
            stabilityMarginNote: "Marge après correction : 1,60 pt entre #2 et #3.",
            suggestedMotif:
              "Validation BGH assistée par Agent : neutralisation du triplon biologie (+6,00 pts).",
            toolTrace: [
              {
                tool: "inspect_anomaly_math",
                inputSummary: "exhibit=crispr-2012",
                finding: "8,85 pts -> 2,85 pts",
              },
            ],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      if (payload.action === "stress_test") {
        return new Response(
          JSON.stringify({
            provider: "groq",
            model: "openai/gpt-oss-120b",
            perturbation: {
              title: "Inversion OCR 2020->2002 et salle erronée",
              affectedExhibitId: "vaccins-arnm-2020",
              fieldLabel: "year & room",
              anomalySummary: "Année transcrite 2002 et salle Societe.",
              rawYear: 2002,
              rawRoom: "societe",
              rawTags: [],
            },
            rationale: "Simule une double erreur d'acquisition optique.",
            toolTrace: [],
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        );
      }

      return new Response(
        JSON.stringify({
          provider: "groq",
          model: "openai/gpt-oss-120b",
          answer: "La marge exacte entre le 2e et le 3e rang corrigés est de 1,60 pt.",
          citedFigures: ["4,45 pts (#2)", "2,85 pts (#3)"],
          toolTrace: [],
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      );
    });

    const { user } = renderRoute("/expo/crispr-2012#data-detective");
    expect(
      await screen.findByRole("heading", { level: 1, name: /CRISPR-Cas9/i }),
    ).toBeInTheDocument();

    // 1. Run autonomous investigation
    await user.click(
      screen.getByRole("button", { name: /Lancer l'enquête de l'Agent BGH/i }),
    );
    expect(
      await screen.findByText(/Triplon confirmé par vérification croisée/i),
    ).toBeInTheDocument();
    expect(screen.getByText(/inspect_anomaly_math/i)).toBeInTheDocument();

    // 1-click motif insertion
    await user.click(
      screen.getByRole("button", { name: /Utiliser ce motif d'audit/i }),
    );
    expect(screen.getByLabelText(/Motif de votre décision/i)).toHaveValue(
      "Validation BGH assistée par Agent : neutralisation du triplon biologie (+6,00 pts).",
    );

    // 2. Generate AI Stress-Test trap case
    await user.click(
      screen.getByRole("button", { name: /Générer un cas piège IA/i }),
    );
    expect(
      await screen.findByText(/Simule une double erreur d'acquisition optique/i),
    ).toBeInTheDocument();
    expect(decisionStore.getScenario("crispr-2012")).toBe("ai_custom");

    // 3. Ask a question to the Agent
    const askInput = screen.getByLabelText(/Interroger l'Agent Inspecteur BGH/i);
    await user.type(askInput, "Quelle est la marge exacte ?");
    await user.click(screen.getByRole("button", { name: /Poser la question/i }));
    expect(
      await screen.findByText(/La marge exacte entre le 2e et le 3e rang/i),
    ).toBeInTheDocument();

    fetchSpy.mockRestore();
  });

  it("generates an executive AI Audit Memo on /data-detective with zero axe violations", async () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch").mockResolvedValueOnce(
      new Response(
        JSON.stringify({
          provider: "groq",
          model: "openai/gpt-oss-120b",
          title: "Procès-Verbal Exécutif BGH — Session 2026",
          executiveSummary: "Contrôle complet des recommandations terminé.",
          keyFindings: ["Dédoublonnage des tags validé."],
          governanceRecommendation: "Automatiser le contrôle à l'ingestion.",
          markdownReport: "# PV BGH\n\nTout est tracé.",
        }),
        { status: 200, headers: { "Content-Type": "application/json" } },
      ),
    );

    const { container, user } = renderRoute("/data-detective");
    expect(
      await screen.findByRole("heading", { level: 1, name: /Data Detective/i }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole("button", { name: /Générer le Procès-Verbal d'Audit IA/i }),
    );
    expect(
      await screen.findByText(/Procès-Verbal Exécutif BGH — Session 2026/i),
    ).toBeInTheDocument();

    const axe = await import("axe-core");
    const results = await axe.default.run(container);
    expect(results.violations).toEqual([]);

    fetchSpy.mockRestore();
  });
});
