// MNÉMO's roulette table, a station in the rotunda: where it stands, and how the visitor reaches it.
import { describe, expect, it } from "vitest";
import { createNav } from "../components/three/museum/nav";
import { exhibits } from "../lib/exhibits";
import { rooms } from "../lib/rooms";
import { GUIDE_STATION, isWalkable, MNEMO_STATION, museumPlan, ROTUNDA_R, SPAWN, walkTowards, zoneAt } from "./museumPlan";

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

describe("the guided tour's kiosk in the rotunda", () => {
  const G = GUIDE_STATION;
  it("stands against the rotunda's wall, ahead of the spawn point, clear of MNÉMO's table", () => {
    expect(plan.stations).toContain(G);
    expect(zoneAt(plan, G.x, G.z)).toEqual({ kind: "rotunda" });
    expect(Math.hypot(G.x, G.z) + G.r).toBeLessThan(ROTUNDA_R);
    expect(G.z).toBeLessThan(SPAWN.z - 8); // in front of the visitor as they arrive
    expect(Math.hypot(G.x - S.x, G.z - S.z)).toBeGreaterThan(5);
  });

  it("cannot be walked through, and its viewpoint faces it", () => {
    expect(isWalkable(plan, G.x, G.z)).toBe(false);
    expect(isWalkable(plan, G.view.x, G.view.z)).toBe(true);
    const nav = createNav(plan);
    nav.approach(G.id);
    expect(nav.get().focus).toBe(G.id);
    expect(nav.path.at(-1)).toEqual({ x: G.view.x, z: G.view.z });
  });
});
