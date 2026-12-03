import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createMemoryRouter, RouterProvider, type RouteObject } from "react-router";
import { VisitedProvider } from "../hooks/VisitedProvider";
import { router as appRouter } from "../router";

/**
 * Renders the real app (layout, providers, routes) at a URL, in memory.
 * Reuses the app router's own route table, so router.tsx needs no test-specific export.
 */
export function renderRoute(url = "/") {
  const router = createMemoryRouter(appRouter.routes as RouteObject[], { initialEntries: [url] });
  const user = userEvent.setup();
  return { router, user, ...render(<RouterProvider router={router} />) };
}

/** Renders a single component inside a router and the visited-memory provider. */
export function renderInApp(ui: ReactNode, url = "/") {
  const router = createMemoryRouter([{ path: "*", element: <VisitedProvider>{ui}</VisitedProvider> }], {
    initialEntries: [url],
  });
  const user = userEvent.setup();
  return { router, user, ...render(<RouterProvider router={router} />) };
}
