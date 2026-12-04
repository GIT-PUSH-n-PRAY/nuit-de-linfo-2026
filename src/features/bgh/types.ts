import { z } from "zod";

export const AnomalyKindSchema = z.enum([
  "duplicate",
  "missing",
  "inconsistent",
  "ai_custom",
]);
export type AnomalyKind = z.infer<typeof AnomalyKindSchema>;

export const DecisionStatusSchema = z.enum(["accepted", "flagged"]);
export type DecisionStatus = z.infer<typeof DecisionStatusSchema>;

export const CustomPerturbationSchema = z.object({
  title: z.string().min(1),
  affectedExhibitId: z.string().min(1),
  fieldLabel: z.string().min(1),
  anomalySummary: z.string().min(1),
  rawYear: z.number().int().optional(),
  rawRoom: z.string().nullable().optional(),
  rawTags: z.array(z.string()).optional(),
});
export type CustomPerturbation = z.infer<typeof CustomPerturbationSchema>;

export interface ScoredCandidate {
  id: string;
  title: string;
  year: number;
  rawYear: number;
  room: string;
  rawRoom: string | null;
  rawTags: string[];
  cleanTags: string[];
  matchedRawTags: string[];
  matchedCleanTags: string[];
  roomBonus: number;
  tagBonus: number;
  yearPenalty: number;
  score: number;
  rank: number;
  hasAnomaly: boolean;
  anomalyNote?: string;
}

export interface AuditReport {
  exhibitId: string;
  exhibitTitle: string;
  scenarioId: AnomalyKind;
  scenarioTitle: string;
  scenarioShortLabel: string;
  anomalySummary: string;
  ruleFormula: string;
  affectedExhibitId: string;
  affectedExhibitTitle: string;
  fieldLabel: string;
  rawValueLabel: string;
  cleanValueLabel: string;
  impactExplanation: string;
  initialRanking: ScoredCandidate[];
  correctedRanking: ScoredCandidate[];
  initialAll: ScoredCandidate[];
  correctedAll: ScoredCandidate[];
}

export const DecisionRecordSchema = z.object({
  id: z.string().min(1),
  exhibitId: z.string().min(1),
  exhibitTitle: z.string().min(1),
  scenarioId: AnomalyKindSchema,
  scenarioTitle: z.string().min(1),
  status: DecisionStatusSchema,
  motif: z.string().min(1),
  createdAt: z
    .string()
    .min(1)
    .refine((v) => !Number.isNaN(Date.parse(v)), "Invalid ISO date"),
  initialSummary: z.string().min(1),
  correctedSummary: z.string().min(1),
});
export type DecisionRecord = z.infer<typeof DecisionRecordSchema>;

export const AuditStateSchema = z.object({
  scenariosByExhibit: z.record(z.string(), AnomalyKindSchema).default({}),
  customByExhibit: z.record(z.string(), CustomPerturbationSchema).default({}),
  activeByKey: z.record(z.string(), DecisionRecordSchema).default({}),
  history: z.array(DecisionRecordSchema).default([]),
});
export type AuditState = z.infer<typeof AuditStateSchema>;

export interface AgentToolTrace {
  tool: string;
  inputSummary: string;
  finding: string;
}

export interface AgentInvestigation {
  provider: "groq" | "deterministic-fallback";
  model: string;
  confidence: number;
  severity: "critique" | "majeure" | "moderee";
  recommendedAction: DecisionStatus;
  headline: string;
  diagnostic: string;
  narrativeCrossCheck: string;
  stabilityMarginNote: string;
  suggestedMotif: string;
  toolTrace: AgentToolTrace[];
}

export interface AgentStressCaseResponse {
  provider: "groq" | "deterministic-fallback";
  model: string;
  perturbation: CustomPerturbation;
  rationale: string;
  toolTrace: AgentToolTrace[];
}

export interface AgentAskResponse {
  provider: "groq" | "deterministic-fallback";
  model: string;
  answer: string;
  citedFigures: string[];
  toolTrace: AgentToolTrace[];
}

export interface AgentMemoResponse {
  provider: "groq" | "deterministic-fallback";
  model: string;
  title: string;
  executiveSummary: string;
  keyFindings: string[];
  governanceRecommendation: string;
  markdownReport: string;
}
