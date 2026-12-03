// Audio guide with a browser that supports speech synthesis (installed before the hook module loads).
import { act, fireEvent, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { makeExhibit } from "../test/factories";
import { renderInApp } from "../test/render";
import { AudioGuide } from "./AudioGuide";

interface FakeUtterance {
  text: string;
  lang: string;
  voice: { name: string; lang: string } | null;
  onend: (() => void) | null;
  onerror: (() => void) | null;
}

const synth = vi.hoisted(() => {
  const fake = {
    speak: vi.fn(),
    cancel: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    getVoices: vi.fn(),
  };
  class Utterance {
    lang = "";
    rate = 1;
    voice = null;
    onend = null;
    onerror = null;
    constructor(public text: string) {}
  }
  Object.defineProperty(window, "speechSynthesis", { value: fake, configurable: true });
  Object.defineProperty(window, "SpeechSynthesisUtterance", { value: Utterance, configurable: true });
  return fake;
});

const exhibit = makeExhibit({ title: "Fusion", year: 2038, story: "Une étoile en bouteille." });
const lastUtterance = () => synth.speak.mock.lastCall![0] as FakeUtterance;

/** Renders the guide and makes the mp3 fail, so the speech fallback shows. */
function renderFallback() {
  const view = renderInApp(<AudioGuide exhibit={exhibit} />);
  fireEvent.error(view.container.querySelector("audio")!);
  return view;
}

beforeEach(() => {
  Object.values(synth).forEach((fn) => fn.mockReset());
  synth.getVoices.mockReturnValue([]);
});

describe("AudioGuide", () => {
  it("plays the pre-generated mp3 first, by id convention or explicit path", () => {
    const { container, unmount } = renderInApp(<AudioGuide exhibit={exhibit} prominent />);
    expect(container.querySelector("audio")).toHaveAttribute("src", "/audio/test-2030.mp3");
    unmount();
    const custom = renderInApp(<AudioGuide exhibit={{ ...exhibit, audio: "/audio/custom.mp3" }} />);
    expect(custom.container.querySelector("audio")).toHaveAttribute("src", "/audio/custom.mp3");
  });

  it("falls back to speech synthesis: play, pause, resume, stop", async () => {
    const { user } = renderFallback();
    expect(screen.getByRole("button", { name: "Arrêter" })).toBeDisabled();

    await user.click(screen.getByRole("button", { name: "Écouter l'histoire" }));
    expect(lastUtterance()).toMatchObject({ text: "Fusion. 2038. Une étoile en bouteille.", lang: "fr-FR" });
    expect(screen.getByText("Lecture en cours")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Mettre en pause" }));
    expect(synth.pause).toHaveBeenCalled();
    expect(screen.getByText("En pause")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Reprendre l'écoute" }));
    expect(synth.resume).toHaveBeenCalled();
    expect(synth.speak).toHaveBeenCalledTimes(1);

    await user.click(screen.getByRole("button", { name: "Arrêter" }));
    expect(synth.cancel).toHaveBeenCalled();
    expect(screen.getByRole("button", { name: "Écouter l'histoire" })).toBeInTheDocument();
  });

  it.each([
    ["the end of speech", "onend"],
    ["a speech error", "onerror"],
  ] as const)("goes back to idle on %s", async (_label, handler) => {
    const { user } = renderFallback();
    await user.click(screen.getByRole("button", { name: "Écouter l'histoire" }));
    act(() => lastUtterance()[handler]!());
    expect(screen.getByRole("button", { name: "Écouter l'histoire" })).toBeInTheDocument();
  });

  it.each([
    ["a natural French voice", [{ name: "Basic", lang: "fr-FR" }, { name: "Denise Natural", lang: "fr-FR" }], "Denise Natural"],
    ["any fr-FR voice", [{ name: "Anna", lang: "de-DE" }, { name: "Thomas", lang: "fr-FR" }], "Thomas"],
    ["another French voice", [{ name: "Amélie", lang: "fr-CA" }], "Amélie"],
    ["no voice at all", [{ name: "Anna", lang: "de-DE" }], null],
  ])("picks %s", async (_label, voices, expected) => {
    synth.getVoices.mockReturnValue(voices);
    const { user } = renderFallback();
    await user.click(screen.getByRole("button", { name: "Écouter l'histoire" }));
    expect(lastUtterance().voice?.name ?? null).toBe(expected);
  });

  it("stops speaking when the visitor leaves the page", () => {
    const { unmount } = renderFallback();
    synth.cancel.mockClear();
    unmount();
    expect(synth.cancel).toHaveBeenCalled();
  });
});
