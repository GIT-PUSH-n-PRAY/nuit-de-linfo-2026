// Visitor display preferences: one shared store (the HUD's "Vue 2D" button and the
// Affichage panel must stay in sync), applied as classes on <html>, persisted locally.
import { readJSON, writeJSON } from "../lib/storage";

export interface A11ySettings {
  textSize: 0 | 1 | 2 | 3;
  easyReading: boolean;
  highContrast: boolean;
  reduceMotion: boolean;
  /** Editorial 2D view: no WebGL at all, light theme */
  view2d: boolean;
}

const KEY = "musee-futur:a11y";
export const A11Y_DEFAULTS: A11ySettings = {
  textSize: 0,
  easyReading: false,
  highContrast: false,
  reduceMotion: false,
  view2d: false,
};

let state: A11ySettings = { ...A11Y_DEFAULTS, ...readJSON<Partial<A11ySettings>>(KEY, {}) };
const listeners = new Set<() => void>();

export function applyA11ySettings(s: A11ySettings = state) {
  const root = document.documentElement;
  root.dataset.textSize = String(s.textSize);
  root.classList.toggle("easy-reading", s.easyReading);
  root.classList.toggle("contrast-high", s.highContrast);
  root.classList.toggle("reduce-motion", s.reduceMotion);
  root.classList.toggle("view-2d", s.view2d);
}

export const a11yStore = {
  get: () => state,
  set(patch: Partial<A11ySettings>) {
    state = { ...state, ...patch };
    applyA11ySettings(state);
    writeJSON(KEY, state);
    listeners.forEach((l) => l());
  },
  reset() {
    this.set(A11Y_DEFAULTS);
  },
  subscribe(listener: () => void) {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
};
