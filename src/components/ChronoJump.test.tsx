import { act, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cosmosStore, PAST_COLOR, WARP_MS, type WarpState } from "../context/cosmosStore";
import { ChronoJump } from "./ChronoJump";

/** Animation frames run by hand, at a chosen time. */
const frames = { queue: [] as FrameRequestCallback[], now: 0 };

function runFrame(at: number) {
  frames.now = at;
  const queued = frames.queue.splice(0);
  act(() => queued.forEach((cb) => cb(at)));
}

function jump(warp: Partial<WarpState>) {
  act(() => cosmosStore.set({ warp: { id: 1, color: "#38BDF8", startedAt: 0, year: null, direction: "none", ...warp } }));
}

beforeEach(() => {
  frames.queue = [];
  frames.now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => frames.now);
  vi.stubGlobal("requestAnimationFrame", (cb: FrameRequestCallback) => frames.queue.push(cb));
  vi.stubGlobal("cancelAnimationFrame", vi.fn());
});
afterEach(() => cosmosStore.set({ warp: null }));

describe("ChronoJump", () => {
  it("shows nothing when no jump is under way", () => {
    const { container } = render(<ChronoJump />);
    expect(container).toBeEmptyDOMElement();
  });

  it("rolls the year counter from 2026 back to the destination", () => {
    const { container } = render(<ChronoJump />);
    jump({ year: 2012, direction: "past", color: PAST_COLOR });
    expect(screen.getByText("Retour vers les archives")).toBeInTheDocument();
    expect(screen.getByText(/2026 ◄/)).toBeInTheDocument();

    runFrame(0);
    const counter = container.querySelector(".text-7xl")!;
    expect(counter).toHaveTextContent("2026");
    runFrame(WARP_MS * 0.35);
    const midway = Number(counter.textContent);
    expect(midway).toBeLessThan(2026);
    expect(midway).toBeGreaterThan(2012);
    runFrame(WARP_MS * 0.7);
    expect(counter).toHaveTextContent("2012");
    expect(frames.queue).toHaveLength(0); // landed: the animation stops
  });

  it("announces a jump to the future", () => {
    render(<ChronoJump />);
    jump({ year: 2040, direction: "future" });
    expect(screen.getByText("Saut vers le futur")).toBeInTheDocument();
    expect(screen.getByText(/2026 ►/)).toBeInTheDocument();
  });

  it("labels a jump that stays in the present", () => {
    render(<ChronoJump />);
    jump({ year: 2026, direction: "none" });
    expect(screen.getByText("Présent")).toBeInTheDocument();
  });

  it("only flashes for a jump without a destination year", () => {
    const { container } = render(<ChronoJump />);
    jump({ year: null });
    expect(container.querySelector(".warp-flash")).toBeInTheDocument();
    expect(container.querySelector(".chrono-hud")).not.toBeInTheDocument();
    expect(frames.queue).toHaveLength(0);
  });

  it("stops its animation when the jump ends", () => {
    render(<ChronoJump />);
    jump({ year: 2040, direction: "future" });
    act(() => cosmosStore.set({ warp: null }));
    expect(cancelAnimationFrame).toHaveBeenCalled();
  });
});
