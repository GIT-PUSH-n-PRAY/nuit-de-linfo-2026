import { useCallback, useSyncExternalStore } from "react";
import { useNavigate } from "react-router";
import { cosmosStore, PAST_COLOR, PRESENT_YEAR, WARP_MS, type TimeDirection } from "../context/cosmosStore";
import { useReducedMotion } from "./useReducedMotion";

export function useCosmos() {
  return useSyncExternalStore(cosmosStore.subscribe, cosmosStore.get, cosmosStore.get);
}

export interface JumpOptions {
  /** Colour of a jump towards the future (the destination room's nebula) */
  color?: string;
  /** Destination year: makes the jump a ChronoJump, backwards (amber) or forwards in time */
  year?: number;
}

export const directionOf = (year: number | undefined): TimeDirection =>
  year === undefined ? "none" : year <= PRESENT_YEAR ? "past" : "future";

/**
 * ChronoJump to another page: stars stretch into light-speed streaks (backwards and amber towards
 * the archives, forwards in the room's colour towards the future) while a year counter rolls from
 * 2026 to the destination. The page changes at the peak. Falls back to a plain crossfade when
 * motion is reduced or the cosmos canvas is not running.
 */
export function useWarp() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  return useCallback(
    (to: string, options: JumpOptions = {}) => {
      const { ready, warp } = cosmosStore.get();
      if (warp) return;
      if (reduced || !ready) {
        navigate(to, { viewTransition: true });
        return;
      }
      const direction = directionOf(options.year);
      const color = direction === "past" ? PAST_COLOR : (options.color ?? "#38BDF8");
      const id = Date.now();
      cosmosStore.set({ warp: { id, color, startedAt: performance.now(), year: options.year ?? null, direction } });
      window.setTimeout(() => navigate(to), WARP_MS * 0.5);
      window.setTimeout(() => {
        if (cosmosStore.get().warp?.id === id) cosmosStore.set({ warp: null });
      }, WARP_MS);
    },
    [navigate, reduced],
  );
}

/** onClick for a real <Link>: plain left clicks jump, modified clicks (new tab…) keep browser behaviour. */
export function useWarpLink() {
  const warp = useWarp();
  return useCallback(
    (to: string, options?: JumpOptions) => (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      warp(to, options);
    },
    [warp],
  );
}
