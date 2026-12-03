import { useCallback, useSyncExternalStore } from "react";
import { useNavigate } from "react-router";
import { cosmosStore, WARP_MS } from "../context/cosmosStore";
import { useReducedMotion } from "./useReducedMotion";

export function useCosmos() {
  return useSyncExternalStore(cosmosStore.subscribe, cosmosStore.get, cosmosStore.get);
}

/**
 * Galaxy warp to another page: stars stretch into light speed, the page changes at the peak.
 * Falls back to a normal navigation when motion is reduced or the cosmos canvas is not running.
 */
export function useWarp() {
  const navigate = useNavigate();
  const reduced = useReducedMotion();

  return useCallback(
    (to: string, color = "#38BDF8") => {
      const { ready, warp } = cosmosStore.get();
      if (warp) return;
      if (reduced || !ready) {
        navigate(to, { viewTransition: true });
        return;
      }
      const id = Date.now();
      cosmosStore.set({ warp: { id, color, startedAt: performance.now() } });
      window.setTimeout(() => navigate(to), WARP_MS * 0.5);
      window.setTimeout(() => {
        if (cosmosStore.get().warp?.id === id) cosmosStore.set({ warp: null });
      }, WARP_MS);
    },
    [navigate, reduced],
  );
}

/** onClick for a real <Link>: plain left clicks warp, modified clicks (new tab…) keep browser behaviour. */
export function useWarpLink() {
  const warp = useWarp();
  return useCallback(
    (to: string, color?: string) => (e: React.MouseEvent<HTMLAnchorElement>) => {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      e.preventDefault();
      warp(to, color);
    },
    [warp],
  );
}
