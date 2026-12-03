/**
 * Partner challenges (défis) plug in here, so nobody needs to edit core pages.
 *
 * - DefiNavSlot      rendered inside the main navigation (Layout.tsx)
 * - DefiExhibitSlot  rendered at the bottom of every exhibit page (ExhibitDetail.tsx)
 * - defiRoutes       spread into the router, before the 404 route (router.tsx)
 *
 * Read or trigger memory restoration with `useVisited()` from "../hooks/useVisited".
 * Extra keys you add to exhibit JSON files are kept by the loader (loose schema).
 */
import type { ReactNode } from "react";
import type { RouteObject } from "react-router";
import type { Exhibit } from "../lib/types";

export function DefiNavSlot(): ReactNode {
  return null;
}

export function DefiExhibitSlot(_props: { exhibit: Exhibit }): ReactNode {
  return null;
}

export const defiRoutes: RouteObject[] = [];
