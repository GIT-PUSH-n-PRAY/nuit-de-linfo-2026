import { describe, expect, it, vi } from "vitest";
import { A11Y_DEFAULTS, a11yStore, applyA11ySettings } from "./a11yStore";
import { cosmosStore } from "./cosmosStore";

const root = document.documentElement;

describe("a11yStore", () => {
  it("applies settings as classes and data attributes on <html>", () => {
    applyA11ySettings({ textSize: 2, easyReading: true, highContrast: true, reduceMotion: true, view2d: true });
    expect(root.dataset.textSize).toBe("2");
    expect([...root.classList]).toEqual(
      expect.arrayContaining(["easy-reading", "contrast-high", "reduce-motion", "view-2d"]),
    );
  });

  it("updates, persists and notifies subscribers", () => {
    const listener = vi.fn();
    const unsubscribe = a11yStore.subscribe(listener);

    a11yStore.set({ highContrast: true });

    expect(a11yStore.get().highContrast).toBe(true);
    expect(root).toHaveClass("contrast-high");
    expect(JSON.parse(window.localStorage.getItem("musee-futur:a11y")!)).toMatchObject({ highContrast: true });
    expect(listener).toHaveBeenCalledOnce();

    unsubscribe();
    a11yStore.reset();
    expect(listener).toHaveBeenCalledOnce();
    expect(a11yStore.get()).toEqual(A11Y_DEFAULTS);
  });
});

describe("cosmosStore", () => {
  it("merges patches and notifies until unsubscribed", () => {
    const listener = vi.fn();
    const unsubscribe = cosmosStore.subscribe(listener);

    cosmosStore.set({ focusRoom: "espace" });
    expect(cosmosStore.get()).toMatchObject({ focusRoom: "espace", warp: null });
    expect(listener).toHaveBeenCalledOnce();

    unsubscribe();
    cosmosStore.set({ focusRoom: null });
    expect(listener).toHaveBeenCalledOnce();
  });
});
