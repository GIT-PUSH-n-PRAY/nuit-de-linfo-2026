import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { createMemoryRouter, RouterProvider } from "react-router";
import { CrashPage } from "./CrashPage";

function renderFailingRoute(error: unknown) {
  vi.spyOn(console, "error").mockImplementation(() => {});
  vi.spyOn(console, "warn").mockImplementation(() => {});
  const router = createMemoryRouter([
    {
      path: "/",
      errorElement: <CrashPage />,
      loader: () => {
        throw error;
      },
      element: <p>never shown</p>,
    },
  ]);
  render(<RouterProvider router={router} />);
}

describe("CrashPage", () => {
  it("shows a friendly message when a page throws", async () => {
    renderFailingRoute(new Error("boom"));
    expect(await screen.findByRole("heading", { name: /ne s'est pas ouverte/ })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Revenir à l'entrée" })).toHaveAttribute("href", "/");
  });

  it("shows the not-found page for a 404 response", async () => {
    renderFailingRoute(new Response(null, { status: 404 }));
    expect(await screen.findByRole("heading", { level: 1 })).toBeInTheDocument();
    expect(screen.queryByText(/ne s'est pas ouverte/)).not.toBeInTheDocument();
  });
});
