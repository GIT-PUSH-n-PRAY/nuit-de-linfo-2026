// The guided tour's bar and subtitles over the museum (the voice itself cannot play in jsdom: the
// HUD then falls back to a clock, which is what these tests use).
import { act, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exhibits } from "../../lib/exhibits";
import { rooms } from "../../lib/rooms";
import { museumPlan } from "../../three/museumPlan";
import { GuideHud } from "./GuideHud";
import { createGuide } from "./store";
import { buildStops } from "./tour";

const stops = buildStops(
  museumPlan(
    rooms.map((r) => r.id),
    exhibits,
  ),
);

beforeEach(() => {
  // no audio in jsdom: play() fails, the HUD times the commentary itself
  vi.spyOn(HTMLMediaElement.prototype, "play").mockRejectedValue(new Error("no audio"));
  vi.spyOn(HTMLMediaElement.prototype, "pause").mockImplementation(() => {});
});
afterEach(() => window.localStorage.clear());

function running() {
  const g = createGuide(stops.length);
  g.start();
  g.ready();
  return g;
}

describe("the guided tour's interface", () => {
  it("shows nothing until the tour starts, then says Nova is on the way", () => {
    const g = createGuide(stops.length);
    const { container } = render(<GuideHud guide={g} stops={stops} />);
    expect(container).toBeEmptyDOMElement();
    act(() => g.start());
    expect(screen.getByRole("status")).toHaveTextContent("Nova, votre guide, arrive…");
  });

  it("shows the stop, and the controls", () => {
    const g = running();
    render(<GuideHud guide={g} stops={stops} />);
    const bar = screen.getByRole("region", { name: "Visite guidée" });
    expect(bar).toHaveTextContent(`étape 1 / ${stops.length}`);
    expect(bar).toHaveTextContent("Bienvenue");
    for (const name of ["Pause", "Suivant", "Quitter Échap"]) expect(screen.getByRole("button", { name })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Voix" })).toBeInTheDocument();
    expect(screen.getByRole("group", { name: "Sous-titres" })).toBeInTheDocument();
  });

  it("subtitles the commentary in the chosen language, or not at all", async () => {
    const user = userEvent.setup();
    const g = running();
    render(<GuideHud guide={g} stops={stops} />);
    act(() => g.arrived());
    expect(await screen.findByTestId("guide-subtitles")).toHaveTextContent(/^Bonjour, je suis Nova/);
    await user.click(within(screen.getByRole("group", { name: "Sous-titres" })).getByRole("button", { name: "EN" }));
    expect(await screen.findByTestId("guide-subtitles")).toHaveTextContent(/^Hello, I'm Nova/);
    expect(screen.getByTestId("guide-subtitles")).toHaveAttribute("lang", "en");
    await user.click(screen.getByRole("button", { name: "Non" }));
    expect(screen.queryByTestId("guide-subtitles")).not.toBeInTheDocument();
    expect(g.get().subtitles).toBe("off");
  });

  it("moves on once the commentary is over", async () => {
    vi.useFakeTimers();
    try {
      const g = running();
      render(<GuideHud guide={g} stops={stops} />);
      act(() => g.arrived());
      await act(() => vi.advanceTimersByTimeAsync(30_000));
      expect(g.get()).toMatchObject({ stop: 1, phase: "walk" });
    } finally {
      vi.useRealTimers();
    }
  });

  it("pauses, resumes, skips and exits from its buttons", async () => {
    const user = userEvent.setup();
    const g = running();
    render(<GuideHud guide={g} stops={stops} />);
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(g.get().status).toBe("paused");
    expect(screen.getByRole("region", { name: "Visite guidée" })).toHaveTextContent("en pause");
    await user.click(screen.getByRole("button", { name: "Reprendre" }));
    expect(g.get().status).toBe("running");
    await user.click(screen.getByRole("button", { name: "Suivant" }));
    expect(g.get().stop).toBe(1);
    expect(screen.getByRole("region", { name: "Visite guidée" })).toHaveTextContent("Climat & Énergie");
    await user.click(screen.getByRole("button", { name: /Quitter/ }));
    expect(g.get().status).toBe("leaving");
    expect(screen.queryByRole("region", { name: "Visite guidée" })).not.toBeInTheDocument();
  });
});
