import type {
  AgentAskResponse,
  AgentInvestigation,
  AgentMemoResponse,
  AgentStressCaseResponse,
  AnomalyKind,
  CustomPerturbation,
  DecisionRecord,
} from "./types";

async function postAgent<T>(body: Record<string, unknown>): Promise<T> {
  const res = await fetch("/api/bgh-agent", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  const data = (await res.json()) as T & { error?: string };
  if (!res.ok) {
    throw new Error(
      data.error ?? `Erreur de communication avec l'Agent BGH (HTTP ${res.status}).`,
    );
  }
  return data;
}

export function investigateWithAgent(params: {
  exhibitId: string;
  scenarioId: AnomalyKind;
  customPerturbation?: CustomPerturbation;
  history: DecisionRecord[];
}): Promise<AgentInvestigation> {
  return postAgent<AgentInvestigation>({
    action: "investigate",
    ...params,
  });
}

export function generateAgentStressCase(params: {
  exhibitId: string;
  history: DecisionRecord[];
}): Promise<AgentStressCaseResponse> {
  return postAgent<AgentStressCaseResponse>({
    action: "stress_test",
    ...params,
  });
}

export function askAgentInspector(params: {
  exhibitId: string;
  scenarioId: AnomalyKind;
  customPerturbation?: CustomPerturbation;
  question: string;
  history: DecisionRecord[];
}): Promise<AgentAskResponse> {
  return postAgent<AgentAskResponse>({
    action: "ask",
    ...params,
  });
}

export function generateAgentAuditMemo(params: {
  history: DecisionRecord[];
}): Promise<AgentMemoResponse> {
  return postAgent<AgentMemoResponse>({
    action: "audit_memo",
    ...params,
  });
}
