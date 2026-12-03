// Tiny external store shared between the HTML interface and the WebGL scenes
// (which run in their own render loop and must not re-render React on every frame).

export type TimeDirection = "past" | "future" | "none";

export interface WarpState {
  id: number;
  /** Colour of the streaks: warm amber towards the archives, the room's nebula towards the future */
  color: string;
  startedAt: number;
  /** Destination year, when the jump goes somewhere in time (ChronoJump) */
  year: number | null;
  direction: TimeDirection;
}

export interface CosmosState {
  /** Room highlighted in the constellation (hovered or focused card) */
  focusRoom: string | null;
  /** A warp transition in progress */
  warp: WarpState | null;
  /** The persistent cosmos canvas is mounted and able to play a warp */
  ready: boolean;
}

let state: CosmosState = { focusRoom: null, warp: null, ready: false };
const listeners = new Set<() => void>();

export const WARP_MS = 900;
export const PRESENT_YEAR = 2026;
/** Light of a jump back to the archives (2006–2026) */
export const PAST_COLOR = "#F59E0B";

export const cosmosStore = {
  get: () => state,
  set(patch: Partial<CosmosState>) {
    state = { ...state, ...patch };
    listeners.forEach((l) => l());
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
