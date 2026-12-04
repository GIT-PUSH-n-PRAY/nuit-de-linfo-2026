import { useEffect, useRef, useState } from "react";

/**
 * Whether the element is on screen right now: follows it in and out, unlike useInView (which latches).
 * GreenSkill GS-3D-03: a canvas scrolled out of view stops drawing. True until the first observation,
 * and always when IntersectionObserver is missing.
 */
export function useOnScreen<T extends Element>(rootMargin = "100px") {
  const ref = useRef<T>(null);
  const [onScreen, setOnScreen] = useState(true);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setOnScreen(entry?.isIntersecting ?? true), { rootMargin });
    observer.observe(el);
    return () => observer.disconnect();
  }, [rootMargin]);

  return [ref, onScreen] as const;
}
