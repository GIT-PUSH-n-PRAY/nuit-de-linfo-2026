import { useSyncExternalStore } from "react";

const query = "(prefers-reduced-motion: reduce)";

function subscribe(cb: () => void) {
  const mq = window.matchMedia(query);
  mq.addEventListener("change", cb);
  const observer = new MutationObserver(cb);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["class"] });
  return () => {
    mq.removeEventListener("change", cb);
    observer.disconnect();
  };
}

/** System preference OR the museum's own "Réduire les animations" setting. */
export function useReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribe,
    () =>
      window.matchMedia(query).matches ||
      document.documentElement.classList.contains("reduce-motion"),
    () => false,
  );
}

/** True when the visitor chose the editorial 2D view (no WebGL). */
export function useView2D(): boolean {
  return useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains("view-2d"),
    () => false,
  );
}

let webgl: boolean | null = null;
/** Whether this browser can create a WebGL context at all. */
export function hasWebGL(): boolean {
  if (webgl === null) {
    try {
      const c = document.createElement("canvas");
      webgl = !!(c.getContext("webgl2") ?? c.getContext("webgl"));
    } catch {
      webgl = false;
    }
  }
  return webgl;
}
