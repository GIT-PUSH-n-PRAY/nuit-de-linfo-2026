// What the machine's screen (HTML, over the museum) and the 3D machine in the rotunda share: the drink
// being made and how far along it is. The screen writes it while its clip plays; the 3D machine reads
// it inside useFrame, so the museum's tree never re-renders while a coffee is made.
import type { DrinkId } from "./drinks";

export type BrewPhase = "idle" | "brewing" | "served";

export interface CoffeeState {
  drink: DrinkId | null;
  phase: BrewPhase;
  /** 0 → 1 while brewing, 1 once served */
  progress: number;
}

export interface CoffeeLink {
  get: () => CoffeeState;
  brew: (drink: DrinkId) => void;
  /** the clip's progress, 0 → 1 */
  advance: (progress: number) => void;
  serve: () => void;
  subscribe: (fn: () => void) => () => void;
}

export function createCoffeeLink(): CoffeeLink {
  let state: CoffeeState = { drink: null, phase: "idle", progress: 0 };
  const subs = new Set<() => void>();
  const set = (next: CoffeeState) => {
    state = next;
    subs.forEach((f) => f());
  };
  return {
    get: () => state,
    brew: (drink) => set({ drink, phase: "brewing", progress: 0 }),
    // no notification: read every frame by the 3D machine, never rendered by React
    advance: (progress) => {
      if (state.phase === "brewing") state.progress = Math.min(1, Math.max(0, progress));
    },
    serve: () => {
      if (state.drink) set({ ...state, phase: "served", progress: 1 });
    },
    subscribe: (fn) => {
      subs.add(fn);
      return () => void subs.delete(fn);
    },
  };
}
