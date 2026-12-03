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
