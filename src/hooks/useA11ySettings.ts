import { useSyncExternalStore } from "react";
import { a11yStore, type A11ySettings } from "../context/a11yStore";

export type { A11ySettings };

/** Shared visitor display settings (text size, easy reading, contrast, motion, 2D view). */
export function useA11ySettings() {
  const settings = useSyncExternalStore(a11yStore.subscribe, a11yStore.get, a11yStore.get);
  return {
    settings,
    update: (patch: Partial<A11ySettings>) => a11yStore.set(patch),
    reset: () => a11yStore.reset(),
  };
}
