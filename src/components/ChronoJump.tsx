import { useEffect, useRef } from "react";
import { PRESENT_YEAR, WARP_MS } from "../context/cosmosStore";
import { useCosmos } from "../hooks/useCosmos";

/**
 * The HTML half of a ChronoJump, over the star streaks drawn by the cosmos canvas: a flash of the
 * destination's light hides the page swap, and a monospace counter rolls from 2026 to the
 * destination year. Purely visual (the new page's focused h1 says where you landed).
 */
export function ChronoJump() {
  const { warp } = useCosmos();
  const counter = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!warp || warp.year === null) return;
    const from = PRESENT_YEAR;
    const to = warp.year;
    let frame = 0;
    const tick = () => {
      // roll fast, land on the year at ~70 % of the jump and hold it
      const p = Math.min(1, (performance.now() - warp.startedAt) / (WARP_MS * 0.7));
      const eased = 1 - Math.pow(1 - p, 3);
      if (counter.current) counter.current.textContent = String(Math.round(from + (to - from) * eased));
      if (p < 1) frame = requestAnimationFrame(tick);
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, [warp]);

  if (!warp) return null;
  const past = warp.direction === "past";

  return (
    <div key={warp.id} aria-hidden="true" className="pointer-events-none fixed inset-0 z-[90]">
      <div
        className="warp-flash absolute inset-0"
        style={{ background: `radial-gradient(circle at 50% 50%, #ffffff 0%, ${warp.color} 30%, transparent 72%)` }}
      />
      {warp.year !== null && (
        <div className="chrono-hud absolute inset-0 grid place-items-center">
          <div className="text-center" style={{ color: warp.color, textShadow: `0 0 28px ${warp.color}` }}>
            <p className="font-mono text-sm uppercase tracking-[0.3em] text-white/80">
              {past ? "Retour vers les archives" : warp.direction === "future" ? "Saut vers le futur" : "Présent"}
            </p>
            <p className="mt-3 flex items-baseline justify-center gap-4 font-mono font-bold tabular-nums">
              <span className="text-3xl text-white/80">
                {PRESENT_YEAR} {past ? "◄" : "►"}
              </span>
              <span ref={counter} className="text-7xl sm:text-8xl">
                {PRESENT_YEAR}
              </span>
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
