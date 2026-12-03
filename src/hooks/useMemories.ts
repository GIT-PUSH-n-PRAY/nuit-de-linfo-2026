import { useCallback, useState } from "react";
import { readJSON, writeJSON } from "../lib/storage";

export interface Memory {
  id: string;
  text: string;
  name?: string;
  createdAt: string;
}

const KEY = "musee-futur:memories";
export const MEMORY_MAX = 280;

function load(): Memory[] {
  const list = readJSON<unknown>(KEY, []);
  return Array.isArray(list)
    ? list.filter((m): m is Memory => typeof m?.text === "string" && typeof m?.id === "string")
    : [];
}

/** Visitors' "memories of the future" for the temporary exhibition. Stored locally, no backend. */
export function useMemories() {
  const [memories, setMemories] = useState<Memory[]>(load);

  const add = useCallback((text: string, name?: string) => {
    const memory: Memory = {
      id: crypto.randomUUID?.() ?? String(Date.now()),
      text: text.trim().slice(0, MEMORY_MAX),
      name: name?.trim() || undefined,
      createdAt: new Date().toISOString(),
    };
    setMemories((prev) => {
      const nextList = [memory, ...prev];
      writeJSON(KEY, nextList);
      return nextList;
    });
  }, []);

  const remove = useCallback((id: string) => {
    setMemories((prev) => {
      const nextList = prev.filter((m) => m.id !== id);
      writeJSON(KEY, nextList);
      return nextList;
    });
  }, []);

  return { memories, add, remove };
}
