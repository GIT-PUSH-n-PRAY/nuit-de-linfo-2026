// The museum's floor plan: a domed rotunda with five doorways, one gallery wing per theme
// radiating from it. Inside a wing: an introduction, the archives bays (≤ 2026), an arch at
// 2026, then the prospective bays. One exhibit per bay, in its own recess between two piers,
// with its picture, its object in a vitrine, its label and its spotlight, all anchored together.
//
// Coordinates: y up, the visitor spawns in the rotunda looking towards -z (the first wing).
// A wing has its own local frame: x across (−left / +right), z along it, from 0 at its doorway
// to negative values outwards (like the corridor of the timeline). A bay has a local frame too:
// x along the wall (+ = the visitor's right when facing it), z out of the wall towards the visitor.
import * as THREE from "three";
import { eraOf, type Era } from "../design/themes";
import type { Exhibit, RoomId } from "../lib/types";

export const ROTUNDA_R = 9;
export const ROTUNDA_H = 8.5;
/** the dome rises this much above the rotunda's cornice (a flattened hemisphere) */
export const DOME_RISE = 4.8;
export const OCULUS_R = 1.9;
export const PLINTH_R = 1.25;

export const DOOR_W = 3.6;
export const DOOR_H = 5.2;
export const WING_HALF = 4.5;
export const WING_H = 7.5;
/** thickness of a wing's front wall, the one with the doorway */
export const FRONT = 0.8;
export const BAY = 5; // length of wall per exhibit
export const PIER_DEPTH = 0.5;
export const PIER_W = 0.7;
export const EYE = 1.65;
export const ART_W = 2.4;
export const ART_H = ART_W / 1.6;
export const ART_Y = 2.75;
/** the picture sits left of the bay's centre to leave room for its label on the right */
export const ART_X = -0.55;
export const LABEL_X = 1.6;
export const LABEL_Y = 1.55;
/** the vitrine stands in front of the picture */
export const VITRINE_Z = 1.75;
export const VITRINE_R = 0.85;

const MARGIN = 0.4; // how close the visitor may walk to a wall

export interface BayPlan {
  exhibit: Exhibit;
  room: RoomId;
  era: Era;
  wing: number;
  /** -1: left wall, 1: right wall */
  side: 1 | -1;
  /** position of the bay's centre along its wing (local z) */
  z: number;
  /** bay frame → world */
  matrix: THREE.Matrix4;
}

export interface Segment {
  era: Era;
  zStart: number;
  zEnd: number;
}

export interface WingPlan {
  index: number;
  room: RoomId;
  /** angle around the rotunda, 0 = straight ahead (-z), clockwise seen from above */
  angle: number;
  /** wing frame → world */
  matrix: THREE.Matrix4;
  /** camera yaw looking out along the wing */
  yaw: number;
  bays: BayPlan[];
  segments: Segment[];
  /** z of the 2026 arch, when the wing has both eras */
  arch: number | null;
  endZ: number;
  /** z of the piers on both walls */
  piers: number[];
  /** benches (local x, z, rotation): one facing the introduction, one facing the end wall */
  benches: { x: number; z: number; ry: number }[];
}

export interface MuseumPlan {
  wings: WingPlan[];
  bays: BayPlan[];
  /** things in the rotunda you walk up to and use like an exhibit (MNÉMO's roulette table) */
  stations: Station[];
}

/**
 * A station: something in the rotunda that is approached, selected and opened like an exhibit,
 * but that is not an exhibit (a défi's game). The visitor walks around its footprint.
 */
export interface Station {
  id: string;
  title: string;
  /** centre of the footprint on the floor, and its radius */
  x: number;
  z: number;
  r: number;
  /** where you stand in front of it */
  view: Pose;
  /** where the camera goes when it is opened, and what it looks at */
  eye: [number, number, number];
  center: [number, number, number];
  /** on a portrait screen the panel is a bottom sheet: look lower, so the station shows above it */
  sheetCenter?: [number, number, number];
}

/**
 * MNÉMO's "Table du Temps": in the rotunda's wall gap directly behind the spawn point (180°),
 * where a brass vase stood. The visitor turns round from the spawn and sees it.
 */
export const MNEMO_STATION: Station = {
  id: "mnemo",
  title: "La Table du Temps",
  x: 0,
  z: 7.55,
  r: 0.75,
  view: { x: 0, z: 5.5, yaw: Math.PI, pitch: -0.28 },
  eye: [0, 2.15, 6.3],
  center: [0.22, 0.8, 7.55],
  sheetCenter: [0, -0.75, 7.3],
};

export const STATIONS: Station[] = [MNEMO_STATION];

export const wingAngle = (i: number) => (i * 2 * Math.PI) / 5;

/** A point of a wing's frame in world space. */
function wingMatrix(angle: number) {
  const dir = new THREE.Vector3(Math.sin(angle), 0, -Math.cos(angle));
  return new THREE.Matrix4().makeRotationY(-angle).setPosition(dir.multiplyScalar(ROTUNDA_R));
}

export function bayMatrix(wing: THREE.Matrix4, side: 1 | -1, z: number) {
  const local = new THREE.Matrix4().makeRotationY(-side * (Math.PI / 2)).setPosition(side * WING_HALF, 0, z);
  return wing.clone().multiply(local);
}

/** Builds the museum from the rooms (in the order of rooms.json) and their exhibits. */
export function museumPlan(roomIds: RoomId[], exhibits: Exhibit[]): MuseumPlan {
  const wings = roomIds.map((room, index): WingPlan => {
    const angle = wingAngle(index);
    const matrix = wingMatrix(angle);
    const list = exhibits.filter((e) => e.room === room).sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
    const archives = list.filter((e) => eraOf(e.year) === "archives");
    const future = list.filter((e) => eraOf(e.year) === "future");

    const bays: BayPlan[] = [];
    let z = -FRONT - 4.2 - BAY / 2; // after the introduction
    const place = (e: Exhibit) => {
      const side: 1 | -1 = bays.length % 2 === 0 ? -1 : 1;
      bays.push({ exhibit: e, room, era: eraOf(e.year), wing: index, side, z, matrix: bayMatrix(matrix, side, z) });
    };
    // two bays face each other across the wing, then the next pair
    archives.forEach((e, i) => {
      place(e);
      if (i % 2 === 1 || i === archives.length - 1) z -= BAY;
    });
    let arch: number | null = null;
    if (archives.length && future.length) {
      arch = z + BAY / 2 - 1.2;
      z -= 2.4;
    }
    future.forEach((e, i) => {
      // keep alternating walls across the arch
      place(e);
      if (i % 2 === 1 || i === future.length - 1) z -= BAY;
    });
    const endZ = z + BAY / 2 - 2.6;

    const segments: Segment[] =
      arch === null
        ? [{ era: archives.length ? "archives" : "future", zStart: 0, zEnd: endZ }]
        : [
            { era: "archives", zStart: 0, zEnd: arch },
            { era: "future", zStart: arch, zEnd: endZ },
          ];

    // a pier on either side of every bay (shared between neighbours), none inside the arch
    const piers = new Set<number>();
    for (const b of bays) for (const p of [b.z + BAY / 2, b.z - BAY / 2]) piers.add(Math.round(p * 100) / 100);
    const pierList = [...piers].filter((p) => p < -FRONT - 0.5 && p > endZ + 0.4 && (arch === null || Math.abs(p - arch) > 1));
    const benches = [
      { x: 2.9, z: -FRONT - 2.3, ry: Math.PI / 2 },
      { x: 0, z: endZ + 1.5, ry: Math.PI },
    ];

    return { index, room, angle, matrix, yaw: -angle, bays, segments, arch, endZ, piers: pierList, benches };
  });
  return { wings, bays: wings.flatMap((w) => w.bays), stations: STATIONS };
}

/* ------------------------------------------------------------------ space */

export type Zone = { kind: "rotunda" } | { kind: "wing"; wing: number; era: Era };

export function toWing(w: WingPlan, x: number, z: number) {
  const p = new THREE.Vector3(x, 0, z).applyMatrix4(w.matrix.clone().invert());
  return { x: p.x, z: p.z };
}

export function fromWing(w: WingPlan, x: number, z: number, y = 0) {
  return new THREE.Vector3(x, y, z).applyMatrix4(w.matrix);
}

export function fromBay(b: BayPlan, x: number, y: number, z: number) {
  return new THREE.Vector3(x, y, z).applyMatrix4(b.matrix);
}

export function zoneAt(plan: MuseumPlan, x: number, z: number): Zone {
  if (Math.hypot(x, z) < ROTUNDA_R - 0.2) return { kind: "rotunda" };
  for (const w of plan.wings) {
    const l = toWing(w, x, z);
    if (Math.abs(l.x) <= WING_HALF + 0.1 && l.z <= 0.6 && l.z >= w.endZ - 0.1) {
      const seg = w.segments.find((s) => l.z <= s.zStart + 0.6 && l.z >= s.zEnd - 0.1) ?? w.segments[0];
      return { kind: "wing", wing: w.index, era: seg?.era ?? "archives" };
    }
  }
  return { kind: "rotunda" };
}

/** Whether the visitor may stand at (x, z): inside the rotunda, a doorway or a wing, clear of plinths and vitrines. */
export function isWalkable(plan: MuseumPlan, x: number, z: number): boolean {
  const r = Math.hypot(x, z);
  if (r < ROTUNDA_R - MARGIN - 0.1) return r > PLINTH_R + MARGIN && !(plan.stations ?? []).some((s) => Math.hypot(x - s.x, z - s.z) < s.r + MARGIN);
  for (const w of plan.wings) {
    const l = toWing(w, x, z);
    // the doorway, through the rotunda wall and the wing's front wall
    if (l.z <= 0.9 && l.z >= -FRONT - MARGIN && Math.abs(l.x) < DOOR_W / 2 - MARGIN) return true;
    if (l.z > -FRONT - MARGIN || l.z < w.endZ + MARGIN) continue;
    if (Math.abs(l.x) > WING_HALF - PIER_DEPTH - MARGIN) continue;
    for (const b of w.bays) {
      const vx = b.side * (WING_HALF - VITRINE_Z);
      const vz = b.z + b.side * ART_X; // the vitrine is in front of the picture, shifted like it
      if (Math.hypot(l.x - vx, l.z - vz) < VITRINE_R) return false;
    }
    for (const b of w.benches) {
      const along = Math.abs(Math.cos(b.ry)) > 0.5; // bench length across the wing (x) or along it (z)
      const dx = Math.abs(l.x - b.x);
      const dz = Math.abs(l.z - b.z);
      if ((along ? dx < 1.1 && dz < 0.55 : dx < 0.55 && dz < 1.1)) return false;
    }
    return true;
  }
  return false;
}

/** The farthest walkable point on the straight way from a to b (b itself when it is reachable). */
export function walkTowards(plan: MuseumPlan, a: { x: number; z: number }, b: { x: number; z: number }) {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15));
  let last = a;
  for (let i = 1; i <= steps; i++) {
    const p = { x: a.x + ((b.x - a.x) * i) / steps, z: a.z + ((b.z - a.z) * i) / steps };
    if (!isWalkable(plan, p.x, p.z)) return last;
    last = p;
  }
  return last;
}

/** Waypoints from a to b: straight within one space, through the doorways and the rotunda otherwise. */
export function route(plan: MuseumPlan, a: { x: number; z: number }, b: { x: number; z: number }) {
  const za = zoneAt(plan, a.x, a.z);
  const zb = zoneAt(plan, b.x, b.z);
  const wa = za.kind === "wing" ? za.wing : null;
  const wb = zb.kind === "wing" ? zb.wing : null;
  const points: { x: number; z: number }[] = [];
  const door = (w: number, outside: boolean) => {
    const wing = plan.wings[w];
    if (!wing) return;
    const p = fromWing(wing, 0, outside ? 1.6 : -FRONT - 1.2);
    points.push({ x: p.x, z: p.z });
  };
  if (wa !== wb) {
    if (wa !== null) {
      door(wa, false);
      door(wa, true);
    }
    if (wb !== null) {
      door(wb, true);
      door(wb, false);
    }
  }
  points.push(b);
  return points;
}

/* ------------------------------------------------------------------ viewpoints */

export interface Pose {
  x: number;
  z: number;
  yaw: number;
  pitch: number;
}

/** yaw that looks from a towards b (camera forward is (-sin yaw, -cos yaw)) */
export const yawTowards = (ax: number, az: number, bx: number, bz: number) => Math.atan2(-(bx - ax), -(bz - az));

export const SPAWN: Pose = { x: 0, z: 6.2, yaw: 0, pitch: -0.04 };

export function wingEntrance(w: WingPlan): Pose {
  const p = fromWing(w, 0, -FRONT - 2.2);
  return { x: p.x, z: p.z, yaw: w.yaw, pitch: -0.03 };
}

/** Standing in front of a bay, a little to the left, looking at the picture and its object. */
export function bayView(b: BayPlan): Pose {
  const eye = fromBay(b, ART_X + 0.45, 0, 4.15);
  const look = fromBay(b, ART_X + 0.45, 0, 0);
  return { x: eye.x, z: eye.z, yaw: yawTowards(eye.x, eye.z, look.x, look.z), pitch: 0.05 };
}

/** World positions of a bay's parts, for lights, inspection and hotspots. */
export function bayPoints(b: BayPlan) {
  return {
    art: fromBay(b, ART_X, ART_Y, 0.06),
    model: fromBay(b, ART_X, 1.24, VITRINE_Z),
    // a wall-washer close to the wall: its cone falls on the picture and the case, not across the floor
    light: fromBay(b, ART_X + 0.2, WING_H - 0.45, 1.8),
    target: fromBay(b, ART_X, 2.1, 0.2),
    /** where the camera starts when inspecting the picture / the object */
    artEye: fromBay(b, ART_X, ART_Y, 1.9),
    modelEye: fromBay(b, ART_X + 0.55, 1.6, VITRINE_Z + 1.2),
  };
}
