// MNÉMO's roulette table, a station in the rotunda: where it stands, and how the visitor reaches it.
import { describe, expect, it } from "vitest";
import { createNav } from "../components/three/museum/nav";
import { exhibits } from "../lib/exhibits";
import { rooms } from "../lib/rooms";
import { COFFEE_STATION, isWalkable, MNEMO_STATION, museumPlan, ROTUNDA_R, SPAWN, walkTowards, zoneAt } from "./museumPlan";

const plan = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);
const S = MNEMO_STATION;

describe("MNÉMO's table in the rotunda", () => {
  it("stands in the rotunda, behind the spawn point, and is part of the plan", () => {
    expect(plan.stations).toContain(S);
    expect(zoneAt(plan, S.x, S.z)).toEqual({ kind: "rotunda" });
    expect(Math.hypot(S.x, S.z) + S.r).toBeLessThan(ROTUNDA_R);
    // the visitor spawns facing -z: the table is at their back
    expect(S.z).toBeGreaterThan(SPAWN.z);
  });

  it("cannot be walked through, but leaves the spawn point and its own viewpoint free", () => {
    expect(isWalkable(plan, S.x, S.z)).toBe(false);
    expect(isWalkable(plan, SPAWN.x, SPAWN.z)).toBe(true);
    expect(isWalkable(plan, S.view.x, S.view.z)).toBe(true);
    const stop = walkTowards(plan, { x: 0, z: 4 }, { x: S.x, z: S.z });
    expect(Math.hypot(stop.x - S.x, stop.z - S.z)).toBeGreaterThanOrEqual(S.r);
  });

  it("is approached like an exhibit: a walk to its viewpoint, facing it", () => {
    const nav = createNav(plan);
    nav.approach(S.id);
    expect(nav.get().focus).toBe(S.id);
    expect(nav.path.at(-1)).toEqual({ x: S.view.x, z: S.view.z });
    expect(nav.arrival?.yaw).toBeCloseTo(Math.PI);
    nav.inspect(S.id, "model");
    expect(nav.get().inspect).toEqual({ id: S.id, mode: "model" });
    nav.back();
    expect(nav.get()).toMatchObject({ inspect: null, focus: S.id });
  });

  it("still ignores ids that are neither an exhibit nor a station", () => {
    const nav = createNav(plan);
    nav.approach("nulle-part");
    expect(nav.get().focus).toBeNull();
  });
});

describe("the Litha coffee counter in the rotunda", () => {
  const C = COFFEE_STATION;
  it("stands in the rotunda, clear of MNÉMO's table, and is part of the plan", () => {
    expect(plan.stations).toContain(C);
    expect(zoneAt(plan, C.x, C.z)).toEqual({ kind: "rotunda" });
    expect(Math.hypot(C.x, C.z) + C.r).toBeLessThan(ROTUNDA_R + 0.5);
    expect(Math.hypot(C.x - S.x, C.z - S.z)).toBeGreaterThan(C.r + S.r + 2);
    // to the visitor's right on arrival
    expect(C.x).toBeGreaterThan(SPAWN.x + 5);
  });

  it("cannot be walked through, leaves its viewpoint free, and is approached facing it", () => {
    expect(isWalkable(plan, C.x, C.z)).toBe(false);
    expect(isWalkable(plan, C.view.x, C.view.z)).toBe(true);
    const nav = createNav(plan);
    nav.approach(C.id);
    expect(nav.get().focus).toBe(C.id);
    expect(nav.path.at(-1)).toEqual({ x: C.view.x, z: C.view.z });
    // facing the counter: the camera's forward points from the viewpoint to it
    const yaw = nav.arrival?.yaw ?? 0;
    const f = { x: -Math.sin(yaw), z: -Math.cos(yaw) };
    const d = Math.hypot(C.x - C.view.x, C.z - C.view.z);
    expect(f.x * (C.x - C.view.x) + f.z * (C.z - C.view.z)).toBeCloseTo(d, 5);
  });
});
