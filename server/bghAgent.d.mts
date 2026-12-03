import type { IncomingMessage, ServerResponse } from "node:http";
import type {
  AgentAskResponse,
  AgentInvestigation,
  AgentMemoResponse,
  AgentStressCaseResponse,
} from "../src/features/bgh/types";

export interface AgentServerOptions {
  apiKey?: string;
  fetchFn?: typeof fetch;
}

export function resolveGroqApiKey(explicitKey?: string): string;

export function handleBghAgentPayload(
  payload: Record<string, unknown>,
  options?: AgentServerOptions,
): Promise<{
  status: number;
  body: Record<string, unknown> &
    Partial<
      AgentInvestigation &
        AgentStressCaseResponse &
        AgentAskResponse &
        AgentMemoResponse
    >;
}>;

export function handleVercelRequest(
  req: IncomingMessage & { body?: unknown },
  res: ServerResponse,
): Promise<void>;

export function createViteBghMiddleware(): (
  req: IncomingMessage,
  res: ServerResponse,
  next: (err?: unknown) => void,
) => Promise<void>;
