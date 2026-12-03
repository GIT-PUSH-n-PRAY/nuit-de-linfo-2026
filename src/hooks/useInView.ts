import { useEffect, useRef, useState } from "react";

/** True once the element has entered the viewport (or immediately if IntersectionObserver is missing). */
export function useInView<T extends Element>(options: IntersectionObserverInit = { threshold: 0.4 }) {
  const ref = useRef<T>(null);
  const [inView, setInView] = useState(typeof IntersectionObserver === "undefined");
  const { root, rootMargin, threshold } = options;

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      ([entry]) => setInView(entry?.isIntersecting ?? false),
      { root, rootMargin, threshold },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [root, rootMargin, threshold]);

  return [ref, inView] as const;
}
