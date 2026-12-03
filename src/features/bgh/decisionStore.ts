import { useSyncExternalStore } from "react";
import { getExhibit } from "../../lib/exhibits";
import { readJSON, writeJSON } from "../../lib/storage";
import type { Exhibit } from "../../lib/types";
import { buildAuditReport } from "./engine";
import {
  AuditStateSchema,
  type AnomalyKind,
  type AuditReport,
  type AuditState,
  type CustomPerturbation,
  type DecisionRecord,
  type DecisionStatus,
  type ScoredCandidate,
} from "./types";

export const STORAGE_KEY = "musee-futur:bgh-audit-v1";

export function makeDecisionKey(exhibitId: string, scenarioId: AnomalyKind): string {
  return `${exhibitId}::${scenarioId}`;
}

function emptyState(): AuditState {
  return {
    scenariosByExhibit: {},
    customByExhibit: {},
    activeByKey: {},
    history: [],
  };
}

function loadState(): AuditState {
  const raw = readJSON<unknown>(STORAGE_KEY, null);
  if (!raw) return emptyState();
  const parsed = AuditStateSchema.safeParse(raw);
  return parsed.success ? parsed.data : emptyState();
}

function formatRankingSummary(list: ScoredCandidate[]): string {
  return list
    .map((c, idx) => `#${idx + 1} ${c.title} (${c.score.toFixed(2).replace(".", ",")} pts)`)
    .join(" · ");
}

function makeId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  return `bgh-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

let currentState: AuditState = loadState();
const listeners = new Set<() => void>();

function emit(): void {
  for (const listener of listeners) listener();
}

function commit(next: AuditState): void {
  currentState = next;
  writeJSON(STORAGE_KEY, next);
  emit();
}

export interface SubmitDecisionInput {
  exhibitId: string;
  scenarioId: AnomalyKind;
  status: DecisionStatus;
  motif: string;
}

export type SubmitDecisionResult =
  | { ok: true; record: DecisionRecord }
  | { ok: false; error: string };

export const decisionStore = {
  getState(): AuditState {
    return currentState;
  },

  subscribe(listener: () => void): () => void {
    listeners.add(listener);
    return () => {
      listeners.delete(listener);
    };
  },

  getScenario(exhibitId: string): AnomalyKind {
    return currentState.scenariosByExhibit[exhibitId] ?? "duplicate";
  },

  getCustomPerturbation(exhibitId: string): CustomPerturbation | undefined {
    return currentState.customByExhibit[exhibitId];
  },

  setCustomPerturbation(
    exhibitId: string,
    perturbation: CustomPerturbation,
  ): void {
    const key = makeDecisionKey(exhibitId, "ai_custom");
    const { [key]: _removed, ...nextActive } = currentState.activeByKey;
    commit({
      ...currentState,
      scenariosByExhibit: {
        ...currentState.scenariosByExhibit,
        [exhibitId]: "ai_custom",
      },
      customByExhibit: {
        ...currentState.customByExhibit,
        [exhibitId]: perturbation,
      },
      activeByKey: nextActive,
    });
  },

  setScenario(exhibitId: string, scenarioId: AnomalyKind): void {
    if (this.getScenario(exhibitId) === scenarioId) return;
    commit({
      ...currentState,
      scenariosByExhibit: {
        ...currentState.scenariosByExhibit,
        [exhibitId]: scenarioId,
      },
    });
  },

  getActiveDecision(
    exhibitId: string,
    scenarioId?: AnomalyKind,
  ): DecisionRecord | undefined {
    const sc = scenarioId ?? this.getScenario(exhibitId);
    return currentState.activeByKey[makeDecisionKey(exhibitId, sc)];
  },

  submitDecision(input: SubmitDecisionInput): SubmitDecisionResult {
    const motif = input.motif.trim();
    if (!motif) {
      return {
        ok: false,
        error: "Veuillez saisir un motif pour tracer votre décision.",
      };
    }

    const exhibit = getExhibit(input.exhibitId);
    if (!exhibit) {
      return {
        ok: false,
        error: "Œuvre introuvable dans le catalogue du musée.",
      };
    }

    const custom = currentState.customByExhibit[exhibit.id];
    const report = buildAuditReport(exhibit, input.scenarioId, custom);
    const record: DecisionRecord = {
      id: makeId(),
      exhibitId: exhibit.id,
      exhibitTitle: exhibit.title,
      scenarioId: input.scenarioId,
      scenarioTitle: report.scenarioTitle,
      status: input.status,
      motif,
      createdAt: new Date().toISOString(),
      initialSummary: formatRankingSummary(report.initialRanking),
      correctedSummary: formatRankingSummary(report.correctedRanking),
    };

    const key = makeDecisionKey(exhibit.id, input.scenarioId);
    commit({
      ...currentState,
      scenariosByExhibit: {
        ...currentState.scenariosByExhibit,
        [exhibit.id]: input.scenarioId,
      },
      activeByKey: {
        ...currentState.activeByKey,
        [key]: record,
      },
      history: [record, ...currentState.history],
    });

    return { ok: true, record };
  },

  replay(exhibitId: string, scenarioId?: AnomalyKind): void {
    const sc = scenarioId ?? this.getScenario(exhibitId);
    const key = makeDecisionKey(exhibitId, sc);
    const { [key]: _removed, ...nextActive } = currentState.activeByKey;
    commit({
      ...currentState,
      scenariosByExhibit: {
        ...currentState.scenariosByExhibit,
        [exhibitId]: sc,
      },
      activeByKey: nextActive,
    });
  },

  reloadFromStorage(): void {
    currentState = loadState();
    emit();
  },

  resetAll(): void {
    commit(emptyState());
  },
};

export function useAuditState(): AuditState {
  return useSyncExternalStore(
    decisionStore.subscribe,
    decisionStore.getState,
    decisionStore.getState,
  );
}

export interface AuditedRecommendationsResult {
  scenarioId: AnomalyKind;
  customPerturbation: CustomPerturbation | undefined;
  report: AuditReport;
  activeDecision: DecisionRecord | undefined;
  displayedCandidates: ScoredCandidate[];
  items: Exhibit[];
}

export function useAuditedRecommendations(
  exhibit: Exhibit,
): AuditedRecommendationsResult {
  const state = useAuditState();
  const scenarioId = state.scenariosByExhibit[exhibit.id] ?? "duplicate";
  const customPerturbation = state.customByExhibit[exhibit.id];
  const report = buildAuditReport(exhibit, scenarioId, customPerturbation);
  const activeDecision = state.activeByKey[makeDecisionKey(exhibit.id, scenarioId)];

  const displayedCandidates =
    activeDecision?.status === "accepted"
      ? report.correctedRanking
      : report.initialRanking;

  const items = displayedCandidates
    .map((c) => getExhibit(c.id))
    .filter((e): e is Exhibit => Boolean(e));

  return {
    scenarioId,
    customPerturbation,
    report,
    activeDecision,
    displayedCandidates,
    items,
  };
}
