// MNÉMO's panel over the 3D museum, in jsdom: the 3D table is not there, so the SpinController's
// idle view lands at once, exactly like the reduced-motion path.
import { screen } from "@testing-library/react";
import axe from "axe-core";
import { describe, expect, it, vi } from "vitest";
import { renderInApp } from "../../../test/render";
import MnemoPanel from "./MnemoPanel";
import { createTableLink } from "./tableLink";

function setup(url = "/casino") {
  const link = createTableLink(() => true);
  const onBack = vi.fn();
  const onVisit = vi.fn();
  // MNÉMO's API is offline: the deal falls back to his carnet or fails, never to the network
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
  return { link, onBack, onVisit, ...renderInApp(<MnemoPanel link={link} onBack={onBack} onVisit={onVisit} />, url) };
}

describe("MnemoPanel", () => {
  it("opens as a museum panel, titled, with the wallet and the way back", async () => {
    const { user, onBack } = setup();
    const title = screen.getByRole("heading", { name: "MNÉMO, le croupier du temps" });
    expect(title).toHaveFocus();
    expect(title.closest("section")).toHaveClass("glass", "mnemo-root");
    expect(screen.getByTitle("Jetons de mémoire")).toHaveTextContent(/\d+ jetons/);
    await user.click(screen.getByRole("button", { name: "Quitter le casino" }));
    expect(onBack).toHaveBeenCalledOnce();
  });

  it("spins the shared controller: the ball's year is shown and announced", async () => {
    const { user, link } = setup();
    await user.click(screen.getByRole("button", { name: "Lancer la bille" }));
    await vi.waitFor(() => expect(link.controller.state).toBe("landed"));
    const year = link.controller.year;
    expect(await screen.findByRole("button", { name: "Relancer la bille" })).toBeInTheDocument();
    expect(screen.getByRole("status").textContent).toContain(String(year));
  });

  it("greets a visitor who comes from an exhibit's year", () => {
    setup("/casino?annee=2015");
    expect(screen.getByText(/Vous arrivez de/)).toHaveTextContent("2015");
  });

  it("has no axe violations (structure, names, ARIA; jsdom cannot measure colour contrast)", async () => {
    const { container } = setup();
    const r = await axe.run(container, { rules: { "color-contrast": { enabled: false } } });
    expect(r.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(" ")).join(", ")}`)).toEqual([]);
  });

  it("toggles the sound, which stays off until asked", async () => {
    const { user } = setup();
    const sound = screen.getByRole("button", { name: "Son" });
    expect(sound).toHaveAttribute("aria-pressed", "false");
    await user.click(sound);
    expect(sound).toHaveAttribute("aria-pressed", "true");
  });
});
