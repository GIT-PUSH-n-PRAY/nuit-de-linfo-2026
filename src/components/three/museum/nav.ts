// Where the visitor is and where they are going. The camera pose and the held keys change every
// frame and live in plain mutable objects (read by the Navigator inside the canvas); what the
// interface shows (zone, focused or inspected exhibit, hover) is a small snapshot React subscribes to.
import { useSyncExternalStore } from "react";
import * as THREE from "three";
import {
  bayView,
  isWalkable,
  ENTRANCE_SPAWN,
  route,
  ROTUNDA_POSE,
  SPAWN,
  walkTowards,
  wingEntrance,
  zoneAt,
  type MuseumPlan,
  type Pose,
  type Zone,
} from "../../../three/museumPlan";

export type InspectMode = "model" | "image";

export interface NavSnapshot {
  zone: Zone;
  /** the exhibit the visitor walked up to */
  focus: string | null;
  inspect: { id: string; mode: InspectMode } | null;
  hover: string | null;
}

interface Leg {
  x: number;
  z: number;
}

export interface Nav {
  plan: MuseumPlan;
  /** where the camera is (smoothed) and where it is heading */
  pose: Pose;
  target: Pose;
  /** waypoints still to walk, and the yaw/pitch to take on arrival */
  path: Leg[];
  arrival: { yaw: number; pitch: number } | null;
  keys: Set<string>;
  reticle: { point: THREE.Vector3; visible: boolean };
  get: () => NavSnapshot;
  subscribe: (cb: () => void) => () => void;
  set: (patch: Partial<NavSnapshot>) => void;
  /* actions */
  turn: (radians: number) => void;
  look: (dYaw: number, dPitch: number) => void;
  step: (metres: number, sideways?: boolean) => void;
  goTo: (x: number, z: number, arrival?: { yaw: number; pitch: number }) => void;
  /** be led (the guided tour): the body goes to (x, z) now, turned towards yaw (unchanged if null) */
  lead: (x: number, z: number, yaw: number | null, pitch: number) => void;
  /** be there at once (changing room from the site's menu) */
  teleport: (pose: Pose) => void;
  goWing: (index: number) => void;
  /** the rotunda */
  goHome: () => void;
  /** back out to the forecourt, facing the facade */
  goEntrance: () => void;
  approach: (id: string) => void;
  inspect: (id: string, mode: InspectMode) => void;
  back: () => void;
}

export const forward = (yaw: number) => ({ x: -Math.sin(yaw), z: -Math.cos(yaw) });

export function createNav(plan: MuseumPlan, start: Pose = SPAWN): Nav {
  let snapshot: NavSnapshot = { zone: zoneAt(plan, start.x, start.z), focus: null, inspect: null, hover: null };
  const listeners = new Set<() => void>();

  const nav: Nav = {
    plan,
    pose: { ...start },
    target: { ...start },
    path: [],
    arrival: null,
    keys: new Set(),
    reticle: { point: new THREE.Vector3(), visible: false },
    get: () => snapshot,
    subscribe: (cb) => {
      listeners.add(cb);
      return () => listeners.delete(cb);
    },
    set: (patch) => {
      const next = { ...snapshot, ...patch };
      if ((Object.keys(patch) as (keyof NavSnapshot)[]).every((k) => next[k] === snapshot[k])) return;
      snapshot = next;
      for (const cb of listeners) cb();
    },

    turn: (radians) => {
      nav.target.yaw += radians;
      nav.arrival = null;
    },
    look: (dYaw, dPitch) => {
      nav.target.yaw += dYaw;
      nav.target.pitch = THREE.MathUtils.clamp(nav.target.pitch + dPitch, -0.7, 0.55);
      nav.arrival = null;
    },
    step: (metres, sideways = false) => {
      const f = forward(nav.target.yaw);
      const d = sideways ? { x: -f.z, z: f.x } : f;
      const to = walkTowards(plan, nav.target, { x: nav.target.x + d.x * metres, z: nav.target.z + d.z * metres });
      nav.path = [to];
      nav.arrival = null;
      nav.set({ focus: null });
    },
    goTo: (x, z, arrival) => {
      const goal = isWalkable(plan, x, z) ? { x, z } : walkTowards(plan, nav.target, { x, z });
      nav.path = route(plan, nav.target, goal);
      nav.arrival = arrival ?? null;
    },
    lead: (x, z, yaw, pitch) => {
      nav.path.length = 0; // in place: called every frame
      nav.arrival = null;
      nav.target.x = x;
      nav.target.z = z;
      if (yaw !== null) nav.target.yaw += angleDelta(nav.target.yaw, yaw);
      nav.target.pitch = pitch;
    },
    teleport: (pose) => {
      Object.assign(nav.pose, pose);
      Object.assign(nav.target, pose);
      nav.path = [];
      nav.arrival = null;
      nav.set({ focus: null, inspect: null, zone: zoneAt(plan, pose.x, pose.z) });
    },
    goWing: (index) => {
      const w = plan.wings[index];
      if (!w) return;
      const e = wingEntrance(w);
      nav.set({ focus: null, inspect: null });
      nav.goTo(e.x, e.z, { yaw: e.yaw, pitch: e.pitch });
    },
    goHome: () => {
      nav.set({ focus: null, inspect: null });
      nav.goTo(ROTUNDA_POSE.x, ROTUNDA_POSE.z, { yaw: ROTUNDA_POSE.yaw, pitch: ROTUNDA_POSE.pitch });
    },
    goEntrance: () => {
      nav.set({ focus: null, inspect: null });
      nav.goTo(ENTRANCE_SPAWN.x, ENTRANCE_SPAWN.z, { yaw: ENTRANCE_SPAWN.yaw, pitch: ENTRANCE_SPAWN.pitch });
    },
    approach: (id) => {
      const b = plan.bays.find((x) => x.exhibit.id === id);
      const st = b ? undefined : (plan.stations ?? []).find((x) => x.id === id);
      const v = b ? bayView(b) : st?.view;
      if (!v) return;
      nav.set({ focus: id, inspect: null });
      nav.goTo(v.x, v.z, { yaw: v.yaw, pitch: v.pitch });
    },
    inspect: (id, mode) => {
      if (snapshot.focus !== id) nav.approach(id);
      nav.set({ focus: id, inspect: { id, mode } });
    },
    back: () => {
      if (snapshot.inspect) {
        const id = snapshot.inspect.id;
        nav.set({ inspect: null });
        nav.approach(id);
      } else if (snapshot.focus) nav.set({ focus: null });
    },
  };
  return nav;
}

export function useNav(nav: Nav): NavSnapshot {
  return useSyncExternalStore(nav.subscribe, nav.get, nav.get);
}

/**
 * One value from the snapshot: the component re-renders only when that value changes (a primitive, or
 * an object kept by reference like `inspect`). The 3D scene uses this, so hovering an exhibit or
 * crossing into a room re-renders the one bay concerned, not the whole museum.
 */
export function useNavSelect<T>(nav: Nav, select: (s: NavSnapshot) => T): T {
  const get = () => select(nav.get());
  return useSyncExternalStore(nav.subscribe, get, get);
}

/** Shortest signed angle from a to b. */
export function angleDelta(a: number, b: number) {
  let d = (b - a) % (Math.PI * 2);
  if (d > Math.PI) d -= Math.PI * 2;
  if (d < -Math.PI) d += Math.PI * 2;
  return d;
}
