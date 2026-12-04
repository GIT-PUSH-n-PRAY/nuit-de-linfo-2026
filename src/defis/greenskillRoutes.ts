import type { RouteObject } from "react-router";

/** /defi-greenskill: its code downloads only when the page is opened. */
export const greenskillRoutes: RouteObject[] = [
  { path: "defi-greenskill", lazy: async () => ({ Component: (await import("./GreenSkillPage")).GreenSkillPage }) },
];
