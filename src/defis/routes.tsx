import type { RouteObject } from "react-router";
import { DataDetectivePage } from "../features/bgh/pages/DataDetectivePage";

export const defiRoutes: RouteObject[] = [
  {
    path: "data-detective",
    element: <DataDetectivePage />,
  },
];
