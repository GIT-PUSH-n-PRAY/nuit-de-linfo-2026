import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { bayCorners, portalOf, seenThrough, throughPortal } from "./culling";
import { DOOR_H, EYE, fromWing, museumPlan } from "./museumPlan";
import { exhibits } from "../lib/exhibits";
import { rooms } from "../lib/rooms";

const plan = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);
const eyeAt = (x: number, z: number) => new THREE.Vector3(x, EYE, z);

describe("portal culling", () => {
  const w = plan.wings[0]!;
  const portal = portalOf(w);

  it("frames the doorway on the rotunda's wall", () => {
    const door = fromWing(w, 0, 0, DOOR_H / 2);
    expect(portal.frame.containsPoint(new THREE.Vector3(door.x, DOOR_H / 2, door.z))).toBe(true);
    // the plane faces into the wing: the rotunda's centre is behind it
    expect(portal.plane.distanceToPoint(eyeAt(0, 0))).toBeLessThan(0);
  });

  it("from the rotunda's centre, sees into the wing facing it", () => {
    const planes = throughPortal(eyeAt(0, 0), portal);
    expect(planes).not.toBeNull();
    expect(w.bays.every((b) => seenThrough(planes, bayCorners(b)))).toBe(true);
  });

  it("looking in at a slant, hides the bays along the wall on the near side", () => {
    const at = fromWing(w, 6, 5);
    const planes = throughPortal(eyeAt(at.x, at.z), portal);
    const seen = w.bays.map((b) => seenThrough(planes, bayCorners(b)));
    expect(seen.some(Boolean)).toBe(true);
    expect(seen.every(Boolean)).toBe(false);
  });

  it("shows every bay when standing in the doorway", () => {
    const at = fromWing(w, 0, -0.2);
    const planes = throughPortal(eyeAt(at.x, at.z), portal);
    expect(planes).toBeNull();
    for (const b of w.bays) expect(seenThrough(planes, bayCorners(b))).toBe(true);
  });

  it("keeps a bay seen through the doorway, even off the axis", () => {
    // standing right in front of the doorway: the whole room opens up
    const at = fromWing(w, 0, 1.5);
    const planes = throughPortal(eyeAt(at.x, at.z), portal);
    expect(w.bays.filter((b) => seenThrough(planes, bayCorners(b))).length).toBeGreaterThanOrEqual(w.bays.length - 1);
  });
});
