import { useEffect, useState } from "react";
import { useReducedMotion } from "../hooks/useReducedMotion";

const GLYPHS = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789#%&*+<>/";

/**
 * Text that "decodes" once, like an AI output resolving: letters settle left to right.
 * Screen readers get the real text immediately; the animation is aria-hidden.
 * With reduced motion, the final text is shown straight away.
 */
export function DecodingText({ text, duration = 1400 }: { text: string; duration?: number }) {
  const reduced = useReducedMotion();
  const [animated, setShown] = useState("");
  const shown = reduced ? text : animated;

  useEffect(() => {
    if (reduced) return;
    let raf = 0;
    const start = performance.now();
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / duration);
      const settled = Math.floor(t * text.length);
      let out = text.slice(0, settled);
      for (let i = settled; i < text.length; i++) {
        const c = text[i] ?? "";
        out += c === " " ? " " : GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
      }
      setShown(out);
      if (t < 1) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [text, duration, reduced]);

  return (
    <>
      <span className="sr-only">{text}</span>
      <span aria-hidden="true">{shown || " "}</span>
    </>
  );
}
