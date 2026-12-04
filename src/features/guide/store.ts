// The guided tour's state, outside React: the HUD subscribes to it, Nova (inside the canvas) reads
// it every frame without re-rendering. Same pattern as the museum's nav store.
//
//   off ──start──▶ loading ──ready──▶ running ──exit / last stop spoken──▶ leaving ──gone──▶ off
//                                      │  ▲
//                                pause │  │ resume
//                                      ▼  │
//                                     paused
//
// At each stop the phase goes from "walk" (Nova walks there, the visitor follows) to "talk" (Nova
// has arrived and the visitor sees it: the commentary plays), then on to the next stop.
import { useSyncExternalStore } from "react";

export type GuideStatus = "off" | "loading" | "running" | "paused" | "leaving";
export type GuidePhase = "walk" | "talk";
export type Lang = "fr" | "en";
export type Subtitles = Lang | "off";

export interface GuideSnapshot {
  status: GuideStatus;
  /** index of the current stop */
  stop: number;
  phase: GuidePhase;
  /** the language Nova speaks */
  voice: Lang;
  subtitles: Subtitles;
  /** counts the resumes: Nova brings the visitor back to where the tour was */
  resumed: number;
}

export interface Guide {
  readonly stops: number;
  get: () => GuideSnapshot;
  subscribe: (cb: () => void) => () => void;
  start: () => void;
  /** Nova is loaded, compiled and on screen */
  ready: () => void;
  /** Nova and the visitor are at the stop: the commentary can start */
  arrived: () => void;
  /** the commentary is over: on to the next stop (or goodbye) */
  spoken: () => void;
  next: () => void;
  pause: () => void;
  resume: () => void;
  exit: () => void;
  /** Nova is back at the kiosk and leaves the scene */
  gone: () => void;
  setVoice: (lang: Lang) => void;
  setSubtitles: (s: Subtitles) => void;
}

const PREFS = "musee:guide";

function loadPrefs(): Pick<GuideSnapshot, "voice" | "subtitles"> {
  const fallback = { voice: "fr" as Lang, subtitles: "fr" as Subtitles };
  try {
    const raw = window.localStorage.getItem(PREFS);
    if (!raw) return fallback;
    const p = JSON.parse(raw) as Partial<GuideSnapshot>;
    return {
      voice: p.voice === "en" ? "en" : "fr",
      subtitles: p.subtitles === "en" || p.subtitles === "off" ? p.subtitles : "fr",
    };
  } catch {
    return fallback;
  }
}

function savePrefs(s: GuideSnapshot) {
  try {
    window.localStorage.setItem(PREFS, JSON.stringify({ voice: s.voice, subtitles: s.subtitles }));
  } catch {
    /* private mode: the choice lasts for this visit only */
  }
}

export function createGuide(stops: number): Guide {
  let snap: GuideSnapshot = { status: "off", stop: 0, phase: "walk", resumed: 0, ...loadPrefs() };
  const listeners = new Set<() => void>();
  const set = (patch: Partial<GuideSnapshot>) => {
    const next = { ...snap, ...patch };
    if ((Object.keys(patch) as (keyof GuideSnapshot)[]).every((k) => next[k] === snap[k])) return;
    snap = next;
    for (const cb of listeners) cb();
  };
  const advance = (to: number) => {
    if (to >= stops) set({ status: "leaving", phase: "walk" });
    else set({ stop: to, phase: "walk" });
  };

  return {
    stops,
    get: () => snap,
    subscribe: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    start: () => {
      if (snap.status === "off") set({ status: "loading", stop: 0, phase: "walk" });
      // Nova is still on screen, walking back to the kiosk: the tour starts again at once
      else if (snap.status === "leaving") set({ status: "running", stop: 0, phase: "walk", resumed: snap.resumed + 1 });
    },
    ready: () => {
      if (snap.status === "loading") set({ status: "running", stop: 0, phase: "walk" });
    },
    arrived: () => {
      if (snap.status === "running" && snap.phase === "walk") set({ phase: "talk" });
    },
    spoken: () => {
      if (snap.status === "running" && snap.phase === "talk") advance(snap.stop + 1);
    },
    next: () => {
      if (snap.status === "running" || snap.status === "paused") {
        if (snap.status === "paused") set({ status: "running", resumed: snap.resumed + 1 });
        advance(snap.stop + 1);
      }
    },
    pause: () => {
      if (snap.status === "running") set({ status: "paused" });
    },
    resume: () => {
      if (snap.status === "paused") set({ status: "running", resumed: snap.resumed + 1 });
    },
    exit: () => {
      if (snap.status === "loading") set({ status: "off" });
      else if (snap.status === "running" || snap.status === "paused") set({ status: "leaving", phase: "walk" });
    },
    gone: () => {
      if (snap.status === "leaving") set({ status: "off", stop: 0, phase: "walk" });
    },
    setVoice: (voice) => {
      set({ voice });
      savePrefs(snap);
    },
    setSubtitles: (subtitles) => {
      set({ subtitles });
      savePrefs(snap);
    },
  };
}

/** One value of the guide's state: the component re-renders only when it changes. */
export function useGuideSelect<T>(guide: Guide, select: (s: GuideSnapshot) => T): T {
  const get = () => select(guide.get());
  return useSyncExternalStore(guide.subscribe, get, get);
}

/** true while the tour holds the visitor (loading, running or paused) */
export const isGuiding = (s: GuideSnapshot) => s.status === "loading" || s.status === "running" || s.status === "paused";
