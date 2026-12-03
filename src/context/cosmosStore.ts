// Tiny external store shared between the HTML interface and the WebGL scenes
// (which run in their own render loop and must not re-render React on every frame).

export interface WarpState {
  id: number;
  /** Nebula colour of the destination */
  color: string;
  startedAt: number;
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

export const WARP_MS = 850;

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
