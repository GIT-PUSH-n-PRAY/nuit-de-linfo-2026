import { useEffect, useState } from "react";
import { readJSON, writeJSON } from "../lib/storage";

export interface A11ySettings {
  textSize: 0 | 1 | 2 | 3;
  easyReading: boolean;
  highContrast: boolean;
  reduceMotion: boolean;
}

const KEY = "musee-futur:a11y";
const DEFAULTS: A11ySettings = { textSize: 0, easyReading: false, highContrast: false, reduceMotion: false };

export function applyA11ySettings(s: A11ySettings) {
  const root = document.documentElement;
  root.dataset.textSize = String(s.textSize);
  root.classList.toggle("easy-reading", s.easyReading);
  root.classList.toggle("contrast-high", s.highContrast);
  root.classList.toggle("reduce-motion", s.reduceMotion);
}

export function loadA11ySettings(): A11ySettings {
  return { ...DEFAULTS, ...readJSON<Partial<A11ySettings>>(KEY, {}) };
}

/** Visitor display preferences, applied as classes on <html> and remembered between visits. */
export function useA11ySettings() {
  const [settings, setSettings] = useState<A11ySettings>(loadA11ySettings);

  useEffect(() => {
    applyA11ySettings(settings);
    writeJSON(KEY, settings);
  }, [settings]);

  const update = (patch: Partial<A11ySettings>) => setSettings((s) => ({ ...s, ...patch }));
  const reset = () => setSettings(DEFAULTS);

  return { settings, update, reset };
}
