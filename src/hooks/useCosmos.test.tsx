// ChronoJump navigation: the warp state shared with the cosmos canvas, and its timing.
import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Link } from "react-router";
import { cosmosStore, PAST_COLOR, WARP_MS } from "../context/cosmosStore";
import { media } from "../test/setup";
import { renderInApp } from "../test/render";
import { directionOf, useWarp, useWarpLink, type JumpOptions } from "./useCosmos";

function JumpButton({ to, options }: { to: string; options?: JumpOptions }) {
  const warp = useWarp();
  return (
    <button type="button" onClick={() => warp(to, options)}>
      Sauter
    </button>
  );
}

function JumpLink({ to, options }: { to: string; options?: JumpOptions }) {
  const warpLink = useWarpLink();
  return (
    <Link to={to} onClick={warpLink(to, options)}>
      Lien
    </Link>
  );
}

/** Renders a jump control with the cosmos ready, then fakes time (rendering needs real timers). */
function renderJump(ui: React.ReactNode) {
  cosmosStore.set({ ready: true });
  const view = renderInApp(ui, "/depart");
  vi.useFakeTimers();
  const path = () => view.router.state.location.pathname;
  return { ...view, path };
}

beforeEach(() => cosmosStore.set({ ready: false, warp: null, focusRoom: null }));
afterEach(() => vi.useRealTimers());

describe("directionOf", () => {
  it.each([
    [undefined, "none"],
    [2012, "past"],
    [2026, "past"],
    [2040, "future"],
  ])("%s → %s", (year, direction) => {
    expect(directionOf(year)).toBe(direction);
  });
});

describe("useWarp", () => {
  it("jumps back in amber, changes page at the peak and ends the warp after WARP_MS", () => {
    const { path } = renderJump(<JumpButton to="/expo/a" options={{ year: 2012, color: "#ff00ff" }} />);
    fireEvent.click(screen.getByRole("button", { name: "Sauter" }));

    expect(cosmosStore.get().warp).toMatchObject({ year: 2012, direction: "past", color: PAST_COLOR });
    expect(path()).toBe("/depart");
    act(() => vi.advanceTimersByTime(WARP_MS * 0.5));
    expect(path()).toBe("/expo/a");
    act(() => vi.advanceTimersByTime(WARP_MS * 0.5));
    expect(cosmosStore.get().warp).toBeNull();
  });

  it.each([
    ["the room's colour towards the future", { year: 2040, color: "#123456" }, { direction: "future", color: "#123456" }],
    ["cyan by default", { year: 2040 }, { direction: "future", color: "#38BDF8" }],
    ["no year for a plain jump", undefined, { direction: "none", year: null }],
  ])("uses %s", (_label, options, expected) => {
    renderJump(<JumpButton to="/x" options={options} />);
    fireEvent.click(screen.getByRole("button", { name: "Sauter" }));
    expect(cosmosStore.get().warp).toMatchObject(expected);
  });

  it("ignores a second jump during a jump, and never clears a newer one", () => {
    renderJump(<JumpButton to="/x" options={{ year: 2030 }} />);
    const button = screen.getByRole("button", { name: "Sauter" });
    fireEvent.click(button);
    const first = cosmosStore.get().warp!;
    fireEvent.click(button);
    expect(cosmosStore.get().warp).toBe(first);

    const newer = { ...first, id: first.id + 1 };
    act(() => cosmosStore.set({ warp: newer }));
    act(() => vi.advanceTimersByTime(WARP_MS));
    expect(cosmosStore.get().warp).toBe(newer);
  });

  it.each([
    ["the cosmos is not running", false, false],
    ["motion is reduced", true, true],
  ])("navigates at once when %s", (_label, ready, reduced) => {
    media.matches = reduced;
    const { path } = renderJump(<JumpButton to="/y" options={{ year: 2040 }} />);
    act(() => cosmosStore.set({ ready }));
    fireEvent.click(screen.getByRole("button", { name: "Sauter" }));
    expect(path()).toBe("/y");
    expect(cosmosStore.get().warp).toBeNull();
  });
});

describe("useWarpLink", () => {
  it("turns a plain left click into a jump", () => {
    const { path } = renderJump(<JumpLink to="/z" options={{ year: 2040 }} />);
    fireEvent.click(screen.getByRole("link", { name: "Lien" }));
    expect(cosmosStore.get().warp).not.toBeNull();
    expect(path()).toBe("/depart");
  });

  it.each([
    ["ctrl-click", { ctrlKey: true }],
    ["cmd-click", { metaKey: true }],
    ["shift-click", { shiftKey: true }],
    ["alt-click", { altKey: true }],
    ["middle click", { button: 1 }],
  ])("keeps the browser's behaviour on a %s", (_label, init) => {
    renderJump(<JumpLink to="/z" />);
    fireEvent.click(screen.getByRole("link", { name: "Lien" }), init);
    expect(cosmosStore.get().warp).toBeNull();
  });

  it("does nothing when the click was already handled", () => {
    renderJump(<JumpLink to="/z" />);
    const link = screen.getByRole("link", { name: "Lien" });
    link.addEventListener("click", (e) => e.preventDefault(), { capture: true });
    fireEvent.click(link);
    expect(cosmosStore.get().warp).toBeNull();
  });
});
