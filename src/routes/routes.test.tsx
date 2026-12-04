// Every page of the museum renders inside the real layout, in the 2D (no-WebGL) mode.
import { screen, waitFor } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoute } from "../test/render";

describe("every page renders with a main heading", () => {
  it.each([
    "/",
    "/portail",
    "/salles",
    "/salle/climat",
    "/expo/crispr-2012",
    "/frise",
    "/visites",
    "/visite/express",
    "/recherche",
    "/recherche?q=ocean",
    "/expo-temporaire",
    "/a-propos",
    "/page-qui-n-existe-pas",
  ])("%s", async (url) => {
    renderRoute(url);
    // generous timeout: the hall ("/") is a lazy route that pulls in three.js
    expect(await screen.findByRole("heading", { level: 1 }, { timeout: 10_000 })).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});

describe("the visit starts in the 3D hall, at /", () => {
  it("/ shows the hall", async () => {
    renderRoute("/");
    expect(await screen.findByRole("heading", { level: 1 }, { timeout: 10_000 })).toHaveTextContent("Le hall du musée");
  });

  it.each([
    ["/hall-3d", ""],
    ["/hall-3d?probe", "?probe"],
  ])("the old address %s redirects to /", async (url, search) => {
    const { router } = renderRoute(url);
    await waitFor(() => expect(router.state.location.pathname).toBe("/"));
    expect(router.state.location.search).toBe(search);
  });

  it("the entrance lives at /portail, linked from the navigation", async () => {
    renderRoute("/portail");
    expect(await screen.findByRole("heading", { level: 1 })).toHaveTextContent("Le Musée du Futur");
    expect(screen.getAllByRole("link", { name: "Le portail" })[0]).toHaveAttribute("href", "/portail");
    expect(screen.getAllByRole("link", { name: "Hall 3D" })[0]).toHaveAttribute("href", "/");
    expect(screen.getByRole("link", { name: /Musée du Futur/ })).toHaveAttribute("href", "/");
    // "/" matches every path: the hall's link must not be marked as the current page elsewhere
    expect(screen.getAllByRole("link", { name: "Hall 3D" })[0]).not.toHaveAttribute("aria-current");
    expect(screen.getAllByRole("link", { name: "Le portail" })[0]).toHaveAttribute("aria-current", "page");
  });
});
