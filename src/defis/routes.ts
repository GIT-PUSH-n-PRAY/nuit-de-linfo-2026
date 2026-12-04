import type { RouteObject } from "react-router";

/** Lazy: the casino (and its three.js wheel) stays out of the museum's first download. */
export const defiRoutes: RouteObject[] = [
  {
    path: "casino/*",
    lazy: () => import("../features/mnemo/MuseumMnemo"),
    handle: { stage: "casino" },
  },
];
