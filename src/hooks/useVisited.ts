import { createContext, useContext } from "react";

export interface VisitedApi {
  isVisited: (id: string) => boolean;
  markVisited: (id: string) => void;
  progress: { visited: number; total: number };
  complete: boolean;
  reset: () => void;
}

export const VisitedContext = createContext<VisitedApi | null>(null);

/** Shared memory-restoration state. Must be used under <VisitedProvider>. */
export function useVisited(): VisitedApi {
  const api = useContext(VisitedContext);
  if (!api) throw new Error("useVisited must be used inside <VisitedProvider>");
  return api;
}
