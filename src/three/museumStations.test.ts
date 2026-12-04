// MNÉMO's roulette table, a station in the rotunda: where it stands, and how the visitor reaches it.
import { describe, expect, it } from "vitest";
import { createNav } from "../components/three/museum/nav";
import { exhibits } from "../lib/exhibits";
import { rooms } from "../lib/rooms";
import { COFFEE_STATION, GUIDE_STATION, isWalkable, MNEMO_STATION, museumPlan, ROTUNDA_POSE, ROTUNDA_R, SPAWN, stationAt, walkTowards, wingAngle, zoneAt } from "./museumPlan";

const plan = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);
const S = MNEMO_STATION;

describe("MNÉMO's table in the rotunda", () => {
  it("stands in the rotunda, in the wall gap between Santé and Espace, and is part of the plan", () => {
    expect(plan.stations).toContain(S);
    expect(zoneAt(plan, S.x, S.z)).toEqual({ kind: "rotunda" });
    expect(Math.hypot(S.x, S.z) + S.r).toBeLessThan(ROTUNDA_R);
    // halfway between the doorways of wings 1 and 2, clear of the entrance's doorway at 180°
    const angle = Math.atan2(S.x, -S.z);
    expect(angle).toBeCloseTo((wingAngle(1) + wingAngle(2)) / 2);
    expect(S.z).toBeLessThan(ROTUNDA_R / 2);
  });

  it("is turned into its gap whole: table, viewpoint, camera and model", () => {
    // turned back by as much as it was turned from 180° (−72°), it is the table as tuned there
    const at180 = stationAt(S, Math.PI + (2 * Math.PI) / 5);
    expect(at180.x).toBeCloseTo(0);
    expect(at180.z).toBeCloseTo(7.55);
    expect(at180.view.yaw).toBeCloseTo(Math.PI);
    expect(at180.ry ?? 0).toBeCloseTo(0);
    // the viewpoint still looks straight at the table
    const toTable = Math.atan2(-(S.x - S.view.x), -(S.z - S.view.z));
    expect(Math.cos(toTable - S.view.yaw)).toBeCloseTo(1);
  });

  it("cannot be walked through, but leaves the spawn point and its own viewpoint free", () => {
    expect(isWalkable(plan, S.x, S.z)).toBe(false);
    expect(isWalkable(plan, ROTUNDA_POSE.x, ROTUNDA_POSE.z)).toBe(true);
    expect(isWalkable(plan, S.view.x, S.view.z)).toBe(true);
    const stop = walkTowards(plan, { x: S.view.x, z: S.view.z }, { x: S.x, z: S.z });
    expect(Math.hypot(stop.x - S.x, stop.z - S.z)).toBeGreaterThanOrEqual(S.r);
  });

  it("is approached like an exhibit: a walk to its viewpoint, facing it", () => {
    const nav = createNav(plan);
    nav.approach(S.id);
    expect(nav.get().focus).toBe(S.id);
    expect(nav.path.at(-1)).toEqual({ x: S.view.x, z: S.view.z });
    expect(nav.arrival?.yaw).toBeCloseTo(S.view.yaw);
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

describe("the Litha coffee counter in the rotunda", () => {
  const C = COFFEE_STATION;
  it("stands in the rotunda, clear of MNÉMO's table, and is part of the plan", () => {
    expect(plan.stations).toContain(C);
    expect(zoneAt(plan, C.x, C.z)).toEqual({ kind: "rotunda" });
    expect(Math.hypot(C.x, C.z) + C.r).toBeLessThan(ROTUNDA_R + 0.5);
    expect(Math.hypot(C.x - S.x, C.z - S.z)).toBeGreaterThan(C.r + S.r + 2);
    // on the visitor's left as they come in, across the doorway from MNÉMO's table, clear of the guide
    expect(C.x).toBeLessThan(-5);
    expect(Math.hypot(C.x - GUIDE_STATION.x, C.z - GUIDE_STATION.z)).toBeGreaterThan(4);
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
