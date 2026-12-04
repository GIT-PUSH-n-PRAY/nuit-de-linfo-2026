// MNÉMO's roulette table, a station in the rotunda: where it stands, and how the visitor reaches it.
import { describe, expect, it } from "vitest";
import { createNav } from "../components/three/museum/nav";
import { exhibits } from "../lib/exhibits";
import { rooms } from "../lib/rooms";
import { isWalkable, MNEMO_STATION, museumPlan, ROTUNDA_POSE, ROTUNDA_R, stationAt, walkTowards, wingAngle, zoneAt } from "./museumPlan";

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
