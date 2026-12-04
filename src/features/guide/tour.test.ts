// The guided tour's itinerary, its commentary and its voice: every stop has its text, its audio and
// its subtitles, in French and in English, and the itinerary goes through the whole museum.
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { exhibits } from "../../lib/exhibits";
import { rooms } from "../../lib/rooms";
import { GUIDE_STATION, isWalkable, museumPlan, PLINTH_R, zoneAt } from "../../three/museumPlan";
import cues from "./cues.json";
import script from "./script.json";
import { aroundPlinth, buildStops, homeOf, stopLabel } from "./tour";
import { clipOf, clipUrl, lineAt, scaleTime } from "./voice";

const plan = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);
const stops = buildStops(plan);

describe("the guided tour's itinerary", () => {
  it("welcomes, visits every room and every exhibit in order, then MNÉMO's table, and says goodbye", () => {
    expect(stops[0]?.id).toBe("welcome");
    expect(stops.at(-2)?.id).toBe("mnemo");
    expect(stops.at(-1)?.id).toBe("farewell");
    expect(stops.filter((s) => s.kind === "wing").map((s) => s.id)).toEqual(rooms.map((r) => `wing-${r.id}`));
    expect(stops.filter((s) => s.kind === "exhibit").map((s) => s.exhibit)).toEqual(plan.bays.map((b) => b.exhibit.id));
    expect(stops).toHaveLength(1 + rooms.length + exhibits.length + 2);
    // a room's exhibits come right after its introduction, along its timeline
    for (const w of plan.wings) {
      const i = stops.findIndex((s) => s.id === `wing-${w.room}`);
      expect(stops.slice(i + 1, i + 1 + w.bays.length).map((s) => s.exhibit)).toEqual(w.bays.map((b) => b.exhibit.id));
    }
  });

  it("places the visitor where they may stand, in the same room as Nova", () => {
    for (const s of stops) {
      expect(isWalkable(plan, s.view.x, s.view.z), `${s.id}: view`).toBe(true);
      const zone = zoneAt(plan, s.robot.x, s.robot.z);
      expect(zone.kind === "wing" ? zone.wing : -1, `${s.id}: Nova's room`).toBe(s.wing);
      // Nova stands a few metres in front of the visitor, never on top of them
      const d = Math.hypot(s.robot.x - s.view.x, s.robot.z - s.view.z);
      expect(d, s.id).toBeGreaterThan(2);
      expect(d, s.id).toBeLessThan(6);
    }
  });

  it("starts and ends beside the kiosk", () => {
    const home = homeOf();
    expect(Math.hypot(home.x - GUIDE_STATION.x, home.z - GUIDE_STATION.z)).toBeLessThan(1.5);
  });

  it("goes round the plinth in the middle of the rotunda", () => {
    const via = aroundPlinth({ x: 0, z: 6 }, { x: 0.3, z: -6 });
    expect(via).toHaveLength(1);
    expect(Math.hypot(via[0]!.x, via[0]!.z)).toBeGreaterThan(PLINTH_R + 0.5);
    expect(aroundPlinth({ x: 5, z: 6 }, { x: 5, z: -6 })).toEqual([]);
  });

  it("names every stop in the tour bar", () => {
    for (const s of stops) expect(stopLabel(s), s.id).not.toBe("");
    expect(stopLabel(stops.find((s) => s.exhibit === "webb-2022"))).toBe("Les premières images du télescope James Webb, 2022");
  });
});

describe("Nova's commentary", () => {
  const text = script as Record<string, { fr: string; en: string }>;
  const timed = cues as unknown as Record<string, Record<string, { d: number; c: [number, number, string][] }>>;

  it.each(["fr", "en"] as const)("has a text, an mp3 and timed subtitles for every stop in %s", (lang) => {
    for (const s of stops) {
      expect(text[s.id]?.[lang], `${s.id} ${lang}`).toBeTruthy();
      expect(existsSync(`public${clipUrl(s.id, lang)}`), `${s.id} ${lang} mp3`).toBe(true);
      const clip = timed[lang]?.[s.id];
      expect(clip, `${s.id} ${lang} cues`).toBeDefined();
      // the subtitles are the text, in order, within the clip
      expect(clip!.c.map((l) => l[2]).join(" ")).toBe(text[s.id]![lang]);
      for (const [a, b] of clip!.c) {
        expect(b).toBeGreaterThan(a);
        expect(b).toBeLessThanOrEqual(clip!.d);
      }
    }
  });

  it("keeps the whole tour's speech to a few minutes", () => {
    const total = stops.reduce((t, s) => t + clipOf(s.id, "fr").d, 0);
    expect(total).toBeLessThan(8 * 60);
  });
});

describe("the subtitles' clock", () => {
  const clip = { d: 10, c: [[0.1, 4, "un"], [4.3, 9.5, "deux"]] as [number, number, string][] };
  it("shows the line being spoken, and nothing in a pause", () => {
    expect(lineAt(clip, 1)).toBe("un");
    expect(lineAt(clip, 6)).toBe("deux");
    expect(lineAt(clip, 9.9)).toBeNull();
  });
  it("follows the voice when the subtitles are in the other language", () => {
    expect(scaleTime(5, { d: 10, c: [] }, { d: 12, c: [] })).toBeCloseTo(6);
  });
  it("reads a stop without timings at a steady pace", () => {
    const c = clipOf("welcome-sans-voix", "fr");
    expect(c.c).toEqual([]);
    expect(c.d).toBeGreaterThan(0);
  });
});
