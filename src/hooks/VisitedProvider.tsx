import { useCallback, useMemo, useState, type ReactNode } from "react";
import { exhibits } from "../lib/exhibits";
import { readJSON, writeJSON } from "../lib/storage";
import { VisitedContext, type VisitedApi } from "./useVisited";

const KEY = "musee-futur:visited";
const knownIds = new Set(exhibits.map((e) => e.id));

function load(): Set<string> {
  const ids = readJSON<unknown>(KEY, []);
  return new Set(Array.isArray(ids) ? ids.filter((id): id is string => knownIds.has(id)) : []);
}

/**
 * Holds which exhibits have been "restored" (visited). One instance wraps the layout,
 * so markVisited() anywhere (exhibit page, tour, défi module) re-renders the progress moon.
 */
export function VisitedProvider({ children }: { children: ReactNode }) {
  const [visited, setVisited] = useState<Set<string>>(load);

  const markVisited = useCallback((id: string) => {
    if (!knownIds.has(id)) return;
    setVisited((prev) => {
      if (prev.has(id)) return prev;
      const nextSet = new Set(prev).add(id);
      writeJSON(KEY, [...nextSet]);
      return nextSet;
    });
  }, []);

  const reset = useCallback(() => {
    writeJSON(KEY, []);
    setVisited(new Set());
  }, []);

  const api = useMemo<VisitedApi>(
    () => ({
      isVisited: (id) => visited.has(id),
      markVisited,
      progress: { visited: visited.size, total: knownIds.size },
      complete: visited.size === knownIds.size,
      reset,
    }),
    [visited, markVisited, reset],
  );

  return <VisitedContext value={api}>{children}</VisitedContext>;
}
