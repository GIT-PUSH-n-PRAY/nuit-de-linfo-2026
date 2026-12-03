// Every page of the museum renders inside the real layout, in the 2D (no-WebGL) mode.
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderRoute } from "../test/render";

describe("every page renders with a main heading", () => {
  it.each([
    "/",
    "/salles",
    "/salle/climat",
    "/expo/crispr-2012",
    "/frise",
    "/visites",
    "/visite/express",
    "/recherche",
    "/recherche?q=ocean",
    "/hall-3d",
    "/expo-temporaire",
    "/a-propos",
    "/page-qui-n-existe-pas",
  ])("%s", async (url) => {
    renderRoute(url);
    // generous timeout: /hall-3d is a lazy route that pulls in three.js
    expect(await screen.findByRole("heading", { level: 1 }, { timeout: 10_000 })).toBeInTheDocument();
    expect(screen.getByRole("main")).toBeInTheDocument();
  });
});
