import { render } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { VisitedProvider } from "../hooks/VisitedProvider";
import { routes } from "../router";

/**
 * Renders the real app (layout, providers, routes) at a URL, in memory.
 * Uses the app's own route table (router.tsx).
 */
export function renderRoute(url = "/") {
  const router = createMemoryRouter(routes, { initialEntries: [url] });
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
