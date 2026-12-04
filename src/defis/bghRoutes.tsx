import type { RouteObject } from "react-router";
import { DataDetectivePage } from "../features/bgh/pages/DataDetectivePage";

export const bghRoutes: RouteObject[] = [
  {
    path: "data-detective",
    element: <DataDetectivePage />,
  },
];
