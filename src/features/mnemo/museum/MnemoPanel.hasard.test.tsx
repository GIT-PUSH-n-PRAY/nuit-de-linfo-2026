// MNÉMO's panel: "Hasard total" (the ball picks a year, chance an exhibit of that year) and skipping
// the ball's animation. The ball's result is forced through the shared SpinController.
import { screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { exhibits } from "../../../lib/exhibits";
import { media } from "../../../test/setup";
import { renderInApp } from "../../../test/render";
import { JACKPOT_PATH } from "../config";
import { JACKPOT_YEAR } from "../core/years";
import MnemoPanel from "./MnemoPanel";
import { createTableLink } from "./tableLink";

function setup() {
  media.matches = true; // reduced motion: the panel waits 0.7 s, not 1.6 s, before walking you there
  const link = createTableLink(() => true);
  const onVisit = vi.fn();
  vi.spyOn(globalThis, "fetch").mockRejectedValue(new Error("offline"));
  const view = renderInApp(<MnemoPanel link={link} onBack={vi.fn()} onVisit={onVisit} />, "/casino");
  return { ...view, link, onVisit, path: () => view.router.state.location.pathname };
}

const hasard = () => screen.getByRole("button", { name: /Hasard total/ });

describe("MnemoPanel, Hasard total", () => {
  it("walks the visitor to an exhibit of the year the ball picked", { timeout: 15_000 }, async () => {
    const { user, link, onVisit } = setup();
    const year = exhibits[0]!.year;
    vi.spyOn(link.controller, "spin").mockReturnValue(Promise.resolve(year));
    await user.click(hasard());
    expect(hasard()).toHaveAttribute("aria-disabled", "true"); // one draw at a time
    await vi.waitFor(() => expect(onVisit).toHaveBeenCalledOnce(), { timeout: 10_000 });
    const picked = exhibits.find((e) => e.id === onVisit.mock.calls[0]![0])!;
    expect(picked.year).toBe(year);
    await vi.waitFor(() => expect(hasard()).toHaveAttribute("aria-disabled", "false")); // re-enabled just after the walk starts
  });

  it.each([
    ["the jackpot year", JACKPOT_YEAR],
    ["a year without exhibits", 1900],
  ])("opens the jackpot page for %s", { timeout: 15_000 }, async (_label, year) => {
    const { user, link, onVisit, path } = setup();
    vi.spyOn(link.controller, "spin").mockReturnValue(Promise.resolve(year));
    await user.click(hasard());
    await vi.waitFor(() => expect(path()).toBe(JACKPOT_PATH), { timeout: 10_000 });
    expect(onVisit).not.toHaveBeenCalled();
  });

  it("does nothing while the ball is already rolling", async () => {
    const { user, link, onVisit } = setup();
    vi.spyOn(link.controller, "spin").mockReturnValue(null);
    await user.click(hasard());
    expect(hasard()).toHaveAttribute("aria-disabled", "false");
    expect(onVisit).not.toHaveBeenCalled();
  });
});

describe("MnemoPanel, skipping the animation", () => {
  it("offers to skip a spin in progress, which lands the ball at once", async () => {
    const { user, link } = setup();
    const skip = vi.fn();
    link.controller.setView({ spinTo: () => new Promise(() => {}), skip, setRotation: () => {} });
    await user.click(screen.getByRole("button", { name: "Lancer la bille" }));
    await user.click(await screen.findByRole("button", { name: "Passer l’animation" }));
    expect(skip).toHaveBeenCalledOnce();
  });
});
