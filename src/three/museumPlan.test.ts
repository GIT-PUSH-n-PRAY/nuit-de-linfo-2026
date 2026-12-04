import { describe, expect, it } from "vitest";
import { exhibits } from "../lib/exhibits";
import { rooms } from "../lib/rooms";
import { ARCH_PILLAR, ENTRANCE, FRONT, ENTRANCE_OBSTACLES, ENTRANCE_SPAWN, entranceHalf, INTRO_HALF, INTRO_Z, PRESENT_ARCH, ROTUNDA_POSE, ROTUNDA_R, TIME_END, TIME_START, WING_HALF, zOfYearIn } from "./museumPlan";
import { ART_X, ART_Y, bayView, fromBay, isWalkable, LABEL_X, LABEL_Y, museumPlan, route, SPAWN, toWing, walkTowards, wingEntrance, zoneAt, BAY } from "./museumPlan";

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
    expect(isWalkable(plan, 0, 40)).toBe(false); // outside, past the forecourt
    expect(isWalkable(plan, 30, -2)).toBe(false); // outside, between two wings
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

describe("the entrance", () => {
  /** walks a route from a to b, as the visitor would, and returns where they end up */
  const walk = (a: { x: number; z: number }, b: { x: number; z: number }) => {
    let from = a;
    for (const p of route(plan, a, b)) {
      const reached = walkTowards(plan, from, p);
      expect(Math.hypot(reached.x - p.x, reached.z - p.z), JSON.stringify(p)).toBeLessThan(0.3);
      from = reached;
    }
    return from;
  };

  it("starts the visit on the forecourt, facing the facade, along the axis through the rotunda", () => {
    expect(SPAWN).toBe(ENTRANCE_SPAWN);
    expect(isWalkable(plan, SPAWN.x, SPAWN.z)).toBe(true);
    expect(zoneAt(plan, SPAWN.x, SPAWN.z)).toEqual({ kind: "entrance", part: "outside" });
    expect(SPAWN.z).toBeGreaterThan(ENTRANCE.facadeZ);
    expect(SPAWN.yaw).toBe(0); // looking towards -z: the doors, the bust, Climat & Énergie
    expect(zoneAt(plan, 0, (ENTRANCE.neckEnd + ENTRANCE.facadeZ) / 2)).toEqual({ kind: "entrance", part: "foyer" });
    expect(zoneAt(plan, ROTUNDA_POSE.x, ROTUNDA_POSE.z)).toEqual({ kind: "rotunda" });
  });

  it("goes in through the facade's middle door, the hall and the vestibule, round the bust, into a wing, and back out", () => {
    const bay = bayView(plan.wings[0]!.bays[0]!);
    const there = walk(SPAWN, bay);
    expect(zoneAt(plan, there.x, there.z)).toMatchObject({ kind: "wing", wing: 0 });
    const back = walk(there, SPAWN);
    expect(Math.hypot(back.x - SPAWN.x, back.z - SPAWN.z)).toBeLessThan(0.3);
    // to the wings beside the entrance too: out through the rotunda, never through a wall
    for (const w of [2, 3]) {
      const v = bayView(plan.wings[w]!.bays[0]!);
      const end = walk(SPAWN, v);
      expect(zoneAt(plan, end.x, end.z)).toMatchObject({ kind: "wing", wing: w });
    }
  });

  it("keeps the visitor off the facade, the closed doors, the desk and the columns", () => {
    expect(isWalkable(plan, 0, ENTRANCE.facadeZ + ENTRANCE.facadeT / 2)).toBe(true); // the open door
    expect(isWalkable(plan, ENTRANCE.sideDoors[0], ENTRANCE.facadeZ + ENTRANCE.facadeT / 2)).toBe(false);
    expect(isWalkable(plan, 3, ENTRANCE.facadeZ + ENTRANCE.facadeT / 2)).toBe(false);
    expect(isWalkable(plan, ENTRANCE.desk.x, ENTRANCE.desk.z)).toBe(false);
    expect(isWalkable(plan, ENTRANCE.columns[2], ENTRANCE.colZ)).toBe(false);
    expect(isWalkable(plan, 1.3, 10)).toBe(false); // beside the vestibule: the wings' corners
    for (const o of ENTRANCE_OBSTACLES) expect(isWalkable(plan, o.x, o.z), JSON.stringify(o)).toBe(false);
  });

  it("stands every wall of it between the two wings flanking it, never inside one", () => {
    for (let z = ENTRANCE.neckEnd; z <= ENTRANCE.plazaEnd; z += 0.5)
      for (const s of [-1, 1]) {
        // a point on the entrance's wall, and its distance to the axis of each wing beside it
        const x = s * (entranceHalf(z) + 0.3);
        for (const w of [plan.wings[2]!, plan.wings[3]!]) {
          const l = toWing(w, x, z);
          const inside = Math.abs(l.x) < WING_HALF && l.z < 0 && l.z > w.endZ;
          expect(inside, `${x.toFixed(2)}, ${z}`).toBe(false);
        }
      }
    // the vestibule passes between the two wings' front corners: its stone may run into their solid
    // front walls, never into the rooms behind them
    for (let z = ROTUNDA_R; z <= ENTRANCE.neckEnd; z += 0.1)
      for (const w of [plan.wings[2]!, plan.wings[3]!]) {
        const l = toWing(w, (w.index === 2 ? 1 : -1) * (ENTRANCE.neckHalf + 0.3), z);
        expect(Math.abs(l.x) > WING_HALF || l.z > -FRONT, `${z.toFixed(1)}`).toBe(true);
      }
  });
});

function fromWingPoint(w: (typeof plan.wings)[number], x: number, z: number) {
  const v = { x, z };
  const e = w.matrix.elements;
  return { x: e[0]! * v.x + e[8]! * v.z + e[12]!, z: e[2]! * v.x + e[10]! * v.z + e[14]! };
}
