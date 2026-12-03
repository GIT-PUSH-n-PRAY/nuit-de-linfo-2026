import { describe, expect, it, vi } from "vitest";
import { handleBghAgentPayload } from "../../../server/bghAgent.mjs";

describe("BGH Groq Tool-Calling Agent server", () => {
  it("executes multi-step Groq tool calls and returns grounded investigation with toolTrace", async () => {
    const mockFetch = vi
      .fn()
      // Round 1: Groq model decides to invoke two tools
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          choices: [
            {
              message: {
                role: "assistant",
                content: null,
                tool_calls: [
                  {
                    id: "call_1",
                    type: "function",
                    function: {
                      name: "inspect_anomaly_math",
                      arguments: JSON.stringify({
                        exhibitId: "crispr-2012",
                        scenarioId: "duplicate",
                      }),
                    },
                  },
                  {
                    id: "call_2",
                    type: "function",
                    function: {
                      name: "audit_story_vs_metadata",
                      arguments: JSON.stringify({
                        exhibitId: "crispr-2012",
                        candidateId: "enzyme-plastique-2018",
                      }),
                    },
                  },
                ],
              },
            },
          ],
        }),
      })
      // Round 2: Groq synthesizes structured JSON after reading tool outputs
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: async () => ({
          choices: [
            {
              message: {
                role: "assistant",
                content: JSON.stringify({
                  confidence: 96,
                  severity: "critique",
                  recommendedAction: "accepted",
                  headline: "Triplon du tag « biologie » confirmé sur l'archive 2018",
                  diagnostic:
                    "L'outil mathématique confirme un biais de +6,00 pts (8,85 pts au lieu de 2,85 pts).",
                  narrativeCrossCheck:
                    "Le récit de 2018 décrit le recyclage enzymatique du PET (salle Inventions) et non la médecine génétique.",
                  stabilityMarginNote:
                    "Après dédoublonnage, Le premier rein imprimé (4,45 pts) conserve 1,60 pt d'avance sur l'enzyme (2,85 pts).",
                  suggestedMotif:
                    "Audit BGH : triplon « biologie » neutralisé (+6,00 pts de biais corrigé), rétablissant Le premier rein imprimé au rang #2.",
                }),
              },
            },
          ],
        }),
      });

    const res = await handleBghAgentPayload(
      {
        action: "investigate",
        exhibitId: "crispr-2012",
        scenarioId: "duplicate",
        history: [],
      },
      { apiKey: "gsk_test_key", fetchFn: mockFetch },
    );

    expect(res.status).toBe(200);
    expect(mockFetch).toHaveBeenCalledTimes(2);
    expect(res.body.provider).toBe("groq");
    expect(res.body.toolTrace!.length).toBeGreaterThanOrEqual(2);
    expect(res.body.toolTrace![0]?.tool).toBe("inspect_anomaly_math");
    expect(res.body.suggestedMotif).toContain("triplon");
  });

  it("falls back cleanly to deterministic tools when apiKey is missing or Groq fails", async () => {
    const res = await handleBghAgentPayload(
      {
        action: "investigate",
        exhibitId: "crispr-2012",
        scenarioId: "inconsistent",
        history: [],
      },
      { apiKey: "" },
    );

    expect(res.status).toBe(200);
    expect(res.body.provider).toBe("deterministic-fallback");
    expect(res.body.toolTrace!.length).toBeGreaterThanOrEqual(2);
    expect(res.body.diagnostic).toContain("2194");

    const stress = await handleBghAgentPayload(
      {
        action: "stress_test",
        exhibitId: "crispr-2012",
      },
      { apiKey: "" },
    );
    expect(stress.status).toBe(200);
    expect(stress.body.perturbation!.affectedExhibitId).not.toBe("crispr-2012");
  });

  it("validates bad requests (empty question on ask, unknown exhibit)", async () => {
    const emptyAsk = await handleBghAgentPayload(
      {
        action: "ask",
        exhibitId: "crispr-2012",
        scenarioId: "duplicate",
        question: "   ",
      },
      { apiKey: "" },
    );
    expect(emptyAsk.status).toBe(400);

    const unknownEx = await handleBghAgentPayload(
      {
        action: "investigate",
        exhibitId: "unknown-9999",
        scenarioId: "duplicate",
      },
      { apiKey: "" },
    );
    expect(unknownEx.status).toBe(404);
  });
});
