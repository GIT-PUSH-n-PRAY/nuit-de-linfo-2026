// Global test setup: DOM matchers, cleanup, and the browser APIs jsdom does not provide.
import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

/** Controllable matchMedia: tests flip `mediaMatches` to simulate prefers-reduced-motion. */
export const media = { matches: false };

beforeEach(() => {
  vi.stubGlobal(
    "matchMedia",
    vi.fn((query: string) => ({
      matches: media.matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  media.matches = false;
  window.localStorage.clear();
  document.documentElement.className = "";
  delete document.documentElement.dataset.textSize;
});
