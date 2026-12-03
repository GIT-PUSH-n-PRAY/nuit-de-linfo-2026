import { describe, expect, it } from "vitest";
import { exhibits } from "../lib/exhibits";
import { rooms } from "../lib/rooms";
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
});
