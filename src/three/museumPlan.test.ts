import { describe, expect, it } from "vitest";
import { exhibits } from "../lib/exhibits";
import { rooms } from "../lib/rooms";
import { ARCH_PILLAR, INTRO_HALF, INTRO_Z, PRESENT_ARCH, TIME_END, TIME_START, zOfYearIn } from "./museumPlan";
import { ART_X, ART_Y, bayView, fromBay, isWalkable, LABEL_X, LABEL_Y, museumPlan, route, SPAWN, toWing, walkTowards, wingEntrance, zoneAt, BAY, WING_HALF } from "./museumPlan";

const plan = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);

describe("museum plan", () => {
  it("hangs every wall label beside its own picture, never nearer to a neighbour's", () => {
    const arts = plan.bays.map((b) => ({ id: b.exhibit.id, p: fromBay(b, ART_X, ART_Y, 0) }));
    for (const b of plan.bays) {
      const label = fromBay(b, LABEL_X, LABEL_Y, 0);
      const nearest = arts.reduce((a, c) => (c.p.distanceTo(label) < a.p.distanceTo(label) ? c : a));
      expect(nearest.id).toBe(b.exhibit.id);
    }
  });

  it("gives every exhibit exactly one bay, in the wing of its own theme", () => {
    expect(plan.bays).toHaveLength(exhibits.length);
    expect(new Set(plan.bays.map((b) => b.exhibit.id)).size).toBe(exhibits.length);
    for (const b of plan.bays) {
      expect(plan.wings[b.wing]?.room).toBe(b.exhibit.room);
      expect(b.room).toBe(b.exhibit.room);
    }
  });

  it("never lets two bays share the same stretch of wall", () => {
    for (const w of plan.wings) {
      for (const a of w.bays)
        for (const b of w.bays) if (a !== b && a.side === b.side) expect(Math.abs(a.z - b.z)).toBeGreaterThanOrEqual(BAY - 0.01);
    }
  });

  it("orders each wing: archives first, then the prospective bays after the 2026 arch", () => {
    for (const w of plan.wings) {
      const years = w.bays.map((b) => b.exhibit.year);
      expect([...years].sort((a, b) => a - b)).toEqual(years);
      if (w.arch !== null) for (const b of w.bays) expect(b.era === "archives" ? b.z > w.arch : b.z < w.arch).toBe(true);
    }
  });

  it("can stand at the entrance, at every wing entrance and in front of every bay", () => {
    expect(isWalkable(plan, SPAWN.x, SPAWN.z)).toBe(true);
    for (const w of plan.wings) {
      const e = wingEntrance(w);
      expect(isWalkable(plan, e.x, e.z)).toBe(true);
    }
    for (const b of plan.bays) {
      const v = bayView(b);
      expect(isWalkable(plan, v.x, v.z), b.exhibit.id).toBe(true);
      expect(zoneAt(plan, v.x, v.z)).toMatchObject({ kind: "wing", wing: b.wing });
    }
  });

  it("keeps the visitor out of the walls and the vitrines", () => {
    const w = plan.wings[0]!;
    const b = w.bays[0]!;
    const local = toWing(w, b.matrix.elements[12]!, b.matrix.elements[14]!);
    expect(Math.abs(Math.abs(local.x) - WING_HALF)).toBeLessThan(0.01);
    expect(isWalkable(plan, b.matrix.elements[12]!, b.matrix.elements[14]!)).toBe(false);
    expect(isWalkable(plan, 0, 0)).toBe(false); // the central plinth
    expect(isWalkable(plan, 0, 30)).toBe(false); // outside
  });

  it("walks from one wing to another through the doorways", () => {
    const a = bayView(plan.wings[0]!.bays[0]!);
    const b = bayView(plan.wings[2]!.bays[0]!);
    const points = route(plan, a, b);
    expect(points.length).toBe(5);
    let from = { x: a.x, z: a.z };
    for (const p of points) {
      const reached = walkTowards(plan, from, p);
      expect(Math.hypot(reached.x - p.x, reached.z - p.z), JSON.stringify(p)).toBeLessThan(0.3);
      from = reached;
    }
  });

  it("lays every wing out as a timeline: each exhibit at its own year, the arch at 2026, later further in", () => {
    for (const w of plan.wings) {
      const years = w.timeline.map((p) => p.year);
      const zs = w.timeline.map((p) => p.z);
      expect(years[0]).toBe(TIME_START);
      expect(years.at(-1)).toBe(TIME_END);
      years.slice(1).forEach((y, i) => expect(y).toBeGreaterThan(years[i]!));
      zs.slice(1).forEach((z, i) => expect(z).toBeLessThan(zs[i]!));
      for (const b of w.bays) expect(zOfYearIn(w, b.exhibit.year)).toBeCloseTo(b.at);
      if (w.arch !== null) expect(zOfYearIn(w, PRESENT_ARCH)).toBeCloseTo(w.arch);
      expect(zOfYearIn(w, TIME_END)).toBeGreaterThan(w.endZ);
    }
  });

  it("stands every period object against a free stretch of wall, in the archives, out of the way", () => {
    for (const w of plan.wings) {
      expect(w.props.length).toBeGreaterThan(0);
      for (const p of w.props) {
        for (const b of w.bays.filter((b) => b.side === p.side)) {
          const ends = [b.z - 2.1 * b.side, b.z + 2.15 * b.side];
          expect(p.z < Math.min(...ends) || p.z > Math.max(...ends), `${p.name} / ${b.exhibit.id}`).toBe(true);
        }
        if (w.arch !== null) expect(p.z).toBeGreaterThan(w.arch);
        if (p.side === -1) expect(Math.abs(p.z - INTRO_Z)).toBeGreaterThan(INTRO_HALF);
        const at = fromWingPoint(w, p.x, p.z);
        expect(isWalkable(plan, at.x, at.z)).toBe(false);
      }
    }
  });

  it("keeps the doorway, the introduction panel and the arch clear of every bay", () => {
    for (const w of plan.wings) {
      for (const b of w.bays) {
        // along its wall a bay runs from its frame or feature panel (bay x -2.1) to its label (+2.15);
        // bay x points to the doorway on the right wall, away from it on the left one
        const ends = [b.z - 2.1 * b.side, b.z + 2.15 * b.side];
        const [top, bottom] = [Math.max(...ends), Math.min(...ends)];
        expect(top).toBeLessThan(-0.8); // inside the front wall
        if (b.side === -1) expect(top).toBeLessThan(INTRO_Z - INTRO_HALF);
        if (w.arch !== null) expect(top < w.arch - 0.6 || bottom > w.arch + 0.6).toBe(true);
      }
      // nothing to bump into in the arch's pillars
      if (w.arch !== null) {
        const p = fromWingPoint(w, WING_HALF - ARCH_PILLAR / 2, w.arch);
        expect(isWalkable(plan, p.x, p.z)).toBe(false);
      }
    }
  });
});

function fromWingPoint(w: (typeof plan.wings)[number], x: number, z: number) {
  const v = { x, z };
  const e = w.matrix.elements;
  return { x: e[0]! * v.x + e[8]! * v.z + e[12]!, z: e[2]! * v.x + e[10]! * v.z + e[14]! };
}
