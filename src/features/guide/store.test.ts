// The guided tour's state machine (see store.ts).
import { afterEach, describe, expect, it } from "vitest";
import { createGuide, isGuiding } from "./store";

afterEach(() => window.localStorage.clear());

describe("the guided tour's state", () => {
  it("loads Nova, then walks and talks stop after stop, then leaves", () => {
    const g = createGuide(2);
    expect(g.get()).toMatchObject({ status: "off" });
    g.start();
    expect(g.get().status).toBe("loading");
    g.arrived(); // not before Nova is there
    expect(g.get().phase).toBe("walk");
    g.ready();
    expect(g.get()).toMatchObject({ status: "running", stop: 0, phase: "walk" });
    g.spoken(); // nothing said yet
    expect(g.get().stop).toBe(0);
    g.arrived();
    expect(g.get().phase).toBe("talk");
    g.spoken();
    expect(g.get()).toMatchObject({ stop: 1, phase: "walk" });
    g.arrived();
    g.spoken();
    expect(g.get().status).toBe("leaving");
    expect(isGuiding(g.get())).toBe(false);
    g.gone();
    expect(g.get()).toMatchObject({ status: "off", stop: 0 });
  });

  it("pauses when the visitor takes over, and resumes where it was", () => {
    const g = createGuide(3);
    g.start();
    g.ready();
    g.arrived();
    g.pause();
    expect(g.get()).toMatchObject({ status: "paused", phase: "talk" });
    expect(isGuiding(g.get())).toBe(true);
    g.spoken(); // a paused commentary does not end
    expect(g.get().stop).toBe(0);
    const before = g.get().resumed;
    g.resume();
    expect(g.get()).toMatchObject({ status: "running", phase: "talk", resumed: before + 1 });
  });

  it("skips to the next stop, even from a pause", () => {
    const g = createGuide(3);
    g.start();
    g.ready();
    g.pause();
    g.next();
    expect(g.get()).toMatchObject({ status: "running", stop: 1, phase: "walk" });
  });

  it("exits at once while loading, and through Nova's goodbye otherwise", () => {
    const g = createGuide(3);
    g.start();
    g.exit();
    expect(g.get().status).toBe("off");
    g.start();
    g.ready();
    g.exit();
    expect(g.get().status).toBe("leaving");
    // asked again while Nova walks away: the tour starts over at once
    g.start();
    expect(g.get()).toMatchObject({ status: "running", stop: 0 });
  });

  it("remembers the voice and subtitle languages", () => {
    const g = createGuide(1);
    expect(g.get()).toMatchObject({ voice: "fr", subtitles: "fr" });
    g.setVoice("en");
    g.setSubtitles("off");
    expect(createGuide(1).get()).toMatchObject({ voice: "en", subtitles: "off" });
  });

  it("notifies only on a real change", () => {
    const g = createGuide(1);
    let calls = 0;
    g.subscribe(() => calls++);
    g.pause(); // not running: nothing happens
    g.setSubtitles("fr"); // already
    expect(calls).toBe(0);
    g.start();
    expect(calls).toBe(1);
  });
});
