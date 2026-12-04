// /defi-greenskill: the GreenSkill page, opened through the app's own routes.
import { screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { renderInApp, renderRoute } from "../test/render";
import { GreenSkillPage } from "./GreenSkillPage";

describe("/defi-greenskill", () => {
  it("presents the skill, offers its download and lists the measured gains", async () => {
    renderRoute("/defi-greenskill");
    expect(await screen.findByRole("heading", { level: 1, name: "GreenSkill Analyser" })).toBeInTheDocument();
    const download = screen.getByRole("link", { name: /Télécharger la skill/ });
    expect(download).toHaveAttribute("href", "/greenskill-analyser.zip");
    expect(download).toHaveAttribute("download");
    expect(screen.getByText("134,4 Mo")).toBeInTheDocument();
    expect(screen.getByText("901 Ko (÷ 153)")).toBeInTheDocument();
  });

  it("names the tab while open, and gives the previous title back when the visitor leaves", () => {
    document.title = "Le Musée du Futur";
    const { unmount } = renderInApp(<GreenSkillPage />);
    expect(document.title).toMatch(/^GreenSkill, l'éco-conception du code/);
    unmount();
    expect(document.title).toBe("Le Musée du Futur");
  });
});
