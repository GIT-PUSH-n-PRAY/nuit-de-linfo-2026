// The museum's floor plan: a domed rotunda with five doorways, one gallery wing per theme
// radiating from it. Every wing is a walk through time: a timeline runs down its floor from 2006
// at the doorway to 2046 at the end wall, the 2026 arch stands at the present, and each exhibit
// hangs at its own year, on alternate walls. One exhibit per bay, with its picture, its object in
// a vitrine, its label and its spotlight, all anchored together.
//
// Coordinates: y up, the visitor spawns on the entrance's forecourt (+z) looking towards -z: through
// the doors, the rotunda and on into the first wing.
// A wing has its own local frame: x across (−left / +right), z along it, from 0 at its doorway
// to negative values outwards (like the corridor of the timeline). A bay has a local frame too:
// x along the wall (+ = the visitor's right when facing it), z out of the wall towards the visitor.
import * as THREE from "three";
import { eraOf, type Era } from "../design/themes";
import { PROPS, type PropItem } from "../data/props";
import type { Exhibit, RoomId } from "../lib/types";

export const ROTUNDA_R = 9;
export const ROTUNDA_H = 8.5;
/** the dome rises this much above the rotunda's cornice (a flattened hemisphere) */
export const DOME_RISE = 4.8;
export const OCULUS_R = 1.9;
export const PLINTH_R = 1.25;

export const DOOR_W = 3.6;
export const DOOR_H = 5.2;
export const WING_HALF = 5.25;
export const WING_H = 7.5;
/** thickness of a wing's front wall, the one with the doorway */
export const FRONT = 0.8;
export const BAY = 5; // length of wall per exhibit
/** how close the visitor may come to the walls (labels, feature panels, the arch's pillars) */
export const WALL_CLEAR = 0.5;
/** metres of floor per year of the timeline, where exhibits leave it free to */
export const YEAR_M = 0.75;
export const TIME_START = 2006;
export const TIME_END = 2046;
/** the arch stands between 2026 and 2027 */
export const PRESENT_ARCH = 2026.5;
/** where 2006 is on a wing's floor, just inside the doorway */
export const TIME_Z0 = -FRONT - 1;
/** the introduction panel, on the left wall just inside the doorway: its centre and half width */
export const INTRO_Z = -FRONT - 2.3;
export const INTRO_HALF = 1.7;
/** the arch's pillars stand this far into the wing from each wall */
export const ARCH_PILLAR = 1.4;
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
  /** where its picture and vitrine are along the wing: its year on the timeline */
  at: number;
  /** bay frame → world */
  matrix: THREE.Matrix4;
}

export interface PropPlan extends PropItem {
  side: 1 | -1;
  /** local x and z of the plinth's centre */
  x: number;
  z: number;
}

/** a plinth for a period object: its radius, and how far its centre stands from the wall */
export const PROP_R = 0.36;
export const PROP_INSET = 0.75;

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
  /** the floor's time scale: (year, z) points, z going down as the years go up; linear between them */
  timeline: { year: number; z: number }[];
  /** benches (local x, z, rotation) */
  benches: { x: number; z: number; ry: number }[];
  /** period objects on plinths against the walls, in the stretches the exhibits leave free */
  props: PropPlan[];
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
  /** the station's own turn about y (its model is built facing the 180° gap) */
  ry?: number;
}

/**
 * A station built for the rotunda's 180° wall gap (at +z, its back to the wall), turned to stand in
 * the gap at `angle` instead: position, viewpoint, camera and model all turn together.
 */
export function stationAt(s: Station, angle: number): Station {
  const d = angle - Math.PI;
  const c = Math.cos(d);
  const n = Math.sin(d);
  const turn = (x: number, z: number) => ({ x: x * c - z * n, z: x * n + z * c });
  const p = turn(s.x, s.z);
  const v = turn(s.view.x, s.view.z);
  const point = ([x, y, z]: [number, number, number]): [number, number, number] => {
    const q = turn(x, z);
    return [q.x, y, q.z];
  };
  return {
    ...s,
    x: p.x,
    z: p.z,
    view: { ...s.view, x: v.x, z: v.z, yaw: s.view.yaw - d },
    eye: point(s.eye),
    center: point(s.center),
    sheetCenter: s.sheetCenter && point(s.sheetCenter),
    ry: (s.ry ?? 0) - d,
  };
}

/**
 * MNÉMO's "Table du Temps": in the rotunda's wall gap between Santé and Espace (108°), where a
 * brass vase stood, on the right as the visitor comes in from the entrance hall. (It stood at 180°,
 * where the entrance doorway now is: it is tuned there and turned into its gap by stationAt.)
 */
export const MNEMO_STATION: Station = stationAt(
  {
    id: "mnemo",
    title: "La Table du Temps",
    x: 0,
    z: 7.55,
    r: 0.75,
    view: { x: 0, z: 5.5, yaw: Math.PI, pitch: -0.28 },
    eye: [0, 1.95, 6.65],
    center: [0.22, 0.8, 7.55],
    sheetCenter: [0, -0.75, 7.3],
  },
  (3 * Math.PI) / 5,
);

/**
 * The guided tour's kiosk: a small screen in the rotunda's wall gap ahead and to the left of the
 * spawn point (where a brass vase stood). It asks the visitor, in French and in English, whether
 * they want a guide; selecting it starts the tour (src/features/guide).
 */
const GUIDE_A = -Math.PI / 5; // the gap between the first and the last wing
const guideAt = (r: number) => ({ x: r * Math.sin(GUIDE_A), z: -r * Math.cos(GUIDE_A) });
const GUIDE_POS = guideAt(7.85);
const GUIDE_VIEW = guideAt(5.7);
export const GUIDE_STATION: Station = {
  id: "guide",
  title: "Visite guidée",
  x: GUIDE_POS.x,
  z: GUIDE_POS.z,
  r: 0.55,
  view: { x: GUIDE_VIEW.x, z: GUIDE_VIEW.z, yaw: Math.atan2(-(GUIDE_POS.x - GUIDE_VIEW.x), -(GUIDE_POS.z - GUIDE_VIEW.z)), pitch: -0.06 },
  eye: [guideAt(6.4).x, 1.6, guideAt(6.4).z],
  center: [GUIDE_POS.x, 1.35, GUIDE_POS.z],
};


export const wingAngle = (i: number) => (i * 2 * Math.PI) / 5;

/* ------------------------------------------------------------------ the entrance */
// The way in, through the rotunda's wall gap at 180° (+z), between wings 2 and 3: a short vestibule
// through the neck the two wings leave between their front corners, a welcome hall that fans out
// with them, the facade and its portico, then a forecourt (the parvis) between the two wings' outer
// walls. Every wall of it follows the wedge the wings leave free: nothing of it stands in a wing.
// The visit starts on the forecourt, looking at the facade, along the axis that runs through the
// doors, the rotunda's bust and on into Climat & Énergie.

const WEDGE_A = wingAngle(2);
/** the front corner of wing 2 nearest the entrance's axis (wing 3's is its mirror image, x < 0) */
const WEDGE = {
  x: Math.sin(WEDGE_A) * ROTUNDA_R + Math.cos(WEDGE_A) * WING_HALF,
  z: -Math.cos(WEDGE_A) * ROTUNDA_R + Math.sin(WEDGE_A) * WING_HALF,
};
/** how far inside the wedge the entrance's own walls stand */
const WEDGE_INSET = 0.35;

/** Half the width of the entrance's hall and forecourt at z: its walls follow the wings' side walls. */
export const entranceHalf = (z: number) => WEDGE.x + (z - WEDGE.z) * Math.tan(Math.PI / 5) - WEDGE_INSET;

export const ENTRANCE = {
  /** half the width of the vestibule (and of the rotunda's doorway into it), and its height */
  neckHalf: 0.95,
  neckH: 4.2,
  /** where the vestibule opens into the hall */
  neckEnd: 11.4,
  /** the facade's inner face and its thickness, and the hall's height */
  facadeZ: 22,
  facadeT: 0.6,
  hallH: 7,
  /** the facade's open middle door, and its two closed side doors (centre x, half width, height) */
  doorHalf: 1.2,
  doorH: 4.2,
  sideDoors: [-4.4, 4.4],
  sideDoorHalf: 0.9,
  sideDoorH: 3.6,
  /** the portico: its columns' line, radius and height, and their x */
  colZ: 24.3,
  colR: 0.42,
  colH: 8.2,
  columns: [-7.8, -4.4, -1.9, 1.9, 4.4, 7.8],
  /** top of the portico's entablature and of the facade */
  top: 9.8,
  /** the far edge of the forecourt (a low parapet) */
  plazaEnd: 39,
  /** in the hall: the welcome desk (centre, turn, length), the museum's map, benches and plants */
  desk: { x: 4.3, z: 17.4, ry: -0.32, w: 2.8 },
  map: { x: -4.1, z: 17, ry: 0.5 },
  benches: [
    { x: -5.6, z: 20.6, ry: Math.PI / 2 - 0.62 },
    { x: 5.6, z: 20.6, ry: -Math.PI / 2 + 0.62 },
  ],
  plants: [
    { x: -2.2, z: 13.3 },
    { x: 2.2, z: 13.3 },
    { x: -8, z: 21.3 },
    { x: 8, z: 21.3 },
  ],
  /** on the forecourt: lamp posts, planters and seats */
  lamps: [
    { x: -6, z: 28.5 },
    { x: 6, z: 28.5 },
    { x: -11, z: 34 },
    { x: 11, z: 34 },
  ],
  planters: [
    { x: -11.2, z: 27.6 },
    { x: 11.2, z: 27.6 },
    { x: -4, z: 37.4 },
    { x: 4, z: 37.4 },
  ],
  seats: [
    { x: -9, z: 31.5, ry: Math.PI / 2 - 0.62 },
    { x: 9, z: 31.5, ry: -Math.PI / 2 + 0.62 },
  ],
} as const;

/** What stands in the way in the hall and on the forecourt, as circles (x, z, radius). */
export const ENTRANCE_OBSTACLES: { x: number; z: number; r: number }[] = (() => {
  const E = ENTRANCE;
  const out: { x: number; z: number; r: number }[] = [];
  // the desk, along its length (three.js turns its local x to (cos ry, -sin ry))
  for (const t of [-1, 0, 1]) out.push({ x: E.desk.x + t * 0.95 * Math.cos(E.desk.ry), z: E.desk.z - t * 0.95 * Math.sin(E.desk.ry), r: 0.6 });
  out.push({ x: E.map.x, z: E.map.z, r: 0.7 });
  for (const b of E.benches) out.push({ x: b.x, z: b.z, r: 0.85 });
  for (const p of E.plants) out.push({ x: p.x, z: p.z, r: 0.45 });
  for (const x of E.columns) out.push({ x, z: E.colZ, r: E.colR + 0.1 });
  for (const l of E.lamps) out.push({ x: l.x, z: l.z, r: 0.2 });
  for (const p of E.planters) out.push({ x: p.x, z: p.z, r: 1 });
  for (const p of E.seats) out.push({ x: p.x, z: p.z, r: 1.2 });
  return out;
})();

export type EntrancePart = "outside" | "foyer";

/** Which part of the entrance (x, z) is in (the hall with its vestibule, or the forecourt), or null. */
export function entrancePart(x: number, z: number): EntrancePart | null {
  const E = ENTRANCE;
  if (z < ROTUNDA_R - 0.6 || z > E.plazaEnd + 0.3) return null;
  if (z <= E.neckEnd) return Math.abs(x) <= E.neckHalf + 0.05 ? "foyer" : null;
  if (Math.abs(x) > entranceHalf(z) + 0.05) return null;
  return z < E.facadeZ + E.facadeT / 2 ? "foyer" : "outside";
}

/** Whether (x, z) is walkable, for a point of the entrance; null when it is not in the entrance. */
function entranceWalkable(x: number, z: number): boolean | null {
  if (entrancePart(x, z) === null) return null;
  const E = ENTRANCE;
  const ax = Math.abs(x);
  const clear = (half: number) => ax < half && !ENTRANCE_OBSTACLES.some((o) => Math.hypot(x - o.x, z - o.z) < o.r + MARGIN);
  // the drum's doorway and the vestibule; then the hall, clear of its back wall beside the vestibule
  if (z <= E.neckEnd + MARGIN) return ax < E.neckHalf - MARGIN;
  // the walls are slanted: the margin across is a little wider than MARGIN
  const side = (z: number) => entranceHalf(z) - MARGIN / Math.cos(Math.PI / 5);
  if (z < E.facadeZ - MARGIN) return clear(side(z));
  if (z <= E.facadeZ + E.facadeT + MARGIN) return ax < E.doorHalf - MARGIN;
  if (z <= E.plazaEnd - MARGIN) return clear(side(z));
  return false;
}

/**
 * Waypoints along the entrance's axis, a doorway at a time (from its outer side to its inner side):
 * the facade's door, from the forecourt into the hall; the vestibule, from the hall into the rotunda.
 */
const SPINE: [{ x: number; z: number }, { x: number; z: number }][] = [
  [
    { x: 0, z: ENTRANCE.facadeZ + ENTRANCE.facadeT + 1.2 },
    { x: 0, z: ENTRANCE.facadeZ - 1.3 },
  ],
  [
    { x: 0, z: ENTRANCE.neckEnd + 0.9 },
    { x: 0, z: ROTUNDA_R - 1.6 },
  ],
];

/** A point of a wing's frame in world space. */
function wingMatrix(angle: number) {
  const dir = new THREE.Vector3(Math.sin(angle), 0, -Math.cos(angle));
  return new THREE.Matrix4().makeRotationY(-angle).setPosition(dir.multiplyScalar(ROTUNDA_R));
}

export function bayMatrix(wing: THREE.Matrix4, side: 1 | -1, z: number) {
  const local = new THREE.Matrix4().makeRotationY(-side * (Math.PI / 2)).setPosition(side * WING_HALF, 0, z);
  return wing.clone().multiply(local);
}

/** z of a year on a wing's floor, before exhibits push each other apart */
const idealZ = (year: number) => TIME_Z0 - (year - TIME_START) * YEAR_M;

/** z of a year on a wing's own time scale (piecewise linear through its anchors). */
export function zOfYearIn(w: Pick<WingPlan, "timeline">, year: number): number {
  const t = w.timeline;
  const first = t[0];
  const last = t[t.length - 1];
  if (!first || !last) return idealZ(year);
  if (year <= first.year) return first.z - (year - first.year) * YEAR_M;
  if (year >= last.year) return last.z - (year - last.year) * YEAR_M;
  for (let i = 1; i < t.length; i++) {
    const a = t[i - 1];
    const b = t[i];
    if (a && b && year <= b.year) return a.z + ((b.z - a.z) * (year - a.year)) / (b.year - a.year || 1);
  }
  return last.z;
}

/**
 * The room's period objects, one per free stretch of wall in the archives part (they are objects of
 * those years), the longest stretches first, alternating walls when it can.
 */
function placeProps(room: RoomId, bays: BayPlan[], arch: number | null, endZ: number): PropPlan[] {
  const items = PROPS[room] ?? [];
  const from = -FRONT - 0.6;
  const to = arch !== null ? arch + 1.2 : endZ + 2.2;
  const gaps: { side: 1 | -1; a: number; b: number }[] = [];
  for (const side of [1, -1] as const) {
    // what already stands against this wall: its bays (frame or panel to label), the introduction
    const taken = bays
      .filter((b) => b.side === side)
      .map((b) => {
        const ends = [b.z - 2.1 * side, b.z + 2.15 * side];
        return { hi: Math.max(...ends) + 0.3, lo: Math.min(...ends) - 0.3 };
      });
    if (side === -1) taken.push({ hi: INTRO_Z + INTRO_HALF + 0.3, lo: INTRO_Z - INTRO_HALF - 0.3 });
    taken.sort((p, q) => q.hi - p.hi);
    let top = from;
    for (const t of taken) {
      if (t.hi < top) gaps.push({ side, a: top, b: Math.max(t.hi, to) });
      top = Math.min(top, t.lo);
    }
    gaps.push({ side, a: top, b: to });
  }
  const free = gaps.filter((g) => g.a - g.b >= 1.4).sort((p, q) => q.a - q.b - (p.a - p.b));
  return items.slice(0, free.length).map((item, i) => {
    const g = free[i] as (typeof free)[number];
    return { ...item, side: g.side, x: g.side * (WING_HALF - PROP_INSET), z: (g.a + g.b) / 2 };
  });
}

/** Builds the museum from the rooms (in the order of rooms.json) and their exhibits. */
export function museumPlan(roomIds: RoomId[], exhibits: Exhibit[]): MuseumPlan {
  const wings = roomIds.map((room, index): WingPlan => {
    const angle = wingAngle(index);
    const matrix = wingMatrix(angle);
    const list = exhibits.filter((e) => e.room === room).sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
    const lastArchive = list.filter((e) => eraOf(e.year) === "archives").length - 1;
    const hasBoth = lastArchive >= 0 && lastArchive < list.length - 1;

    // Each exhibit at its year, on alternate walls (the first on the right, facing the
    // introduction), pushed further only when it would crowd a neighbour, the introduction or the arch.
    const bays: BayPlan[] = [];
    // a bay's wall reaches this far either side of its picture (frame or feature panel, then the label)
    const reach = 2.75;
    let arch: number | null = null;
    list.forEach((e, i) => {
      const side: 1 | -1 = i % 2 === 0 ? 1 : -1;
      let at = idealZ(e.year);
      const prev = bays[i - 1];
      const sameWall = bays[i - 2];
      if (prev) at = Math.min(at, prev.at - 1.6); // nodes never touch on the floor
      if (sameWall) at = Math.min(at, sameWall.at - BAY);
      // clear of the doorway on the right, of the introduction panel on the left
      at = Math.min(at, side === 1 ? -FRONT - reach - 0.3 : INTRO_Z - INTRO_HALF - reach - 0.2);
      if (hasBoth && i === lastArchive + 1) {
        arch = Math.min(idealZ(PRESENT_ARCH), (prev?.at ?? 0) - 3.5);
        at = Math.min(at, arch - 3.5);
      }
      const z = at - side * ART_X; // the picture is left of the bay's centre
      bays.push({ exhibit: e, room, era: eraOf(e.year), wing: index, side, z, at, matrix: bayMatrix(matrix, side, z) });
    });
    const lastAt = bays[bays.length - 1]?.at ?? TIME_Z0;
    const endYearZ = Math.min(idealZ(TIME_END), lastAt - 1);
    const endZ = Math.min(endYearZ - 2.6, lastAt - reach - 0.6);

    const timeline: { year: number; z: number }[] = [{ year: TIME_START, z: TIME_Z0 }];
    const anchor = (year: number, z: number) => {
      const last = timeline[timeline.length - 1];
      if (last && year > last.year && z < last.z) timeline.push({ year, z });
    };
    for (const b of bays) {
      if (arch !== null && b.era === "future") anchor(PRESENT_ARCH, arch);
      anchor(b.exhibit.year, b.at);
    }
    anchor(TIME_END, endYearZ);

    const segments: Segment[] =
      arch === null
        ? [{ era: list[0] && eraOf(list[0].year) === "future" ? "future" : "archives", zStart: 0, zEnd: endZ }]
        : [
            { era: "archives", zStart: 0, zEnd: arch },
            { era: "future", zStart: arch, zEnd: endZ },
          ];
    // one bench at the end of the walk, facing back down the timeline is the visitor's reward
    const benches = [{ x: 0, z: endZ + 1.3, ry: Math.PI }];
    const props = placeProps(room, bays, arch, endZ);

    return { index, room, angle, matrix, yaw: -angle, bays, segments, arch, endZ, timeline, benches, props };
  });
  return { wings, bays: wings.flatMap((w) => w.bays), stations: STATIONS };
}

/* ------------------------------------------------------------------ space */

export type Zone = { kind: "rotunda" } | { kind: "entrance"; part: EntrancePart } | { kind: "wing"; wing: number; era: Era };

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
  const part = entrancePart(x, z);
  if (part) return { kind: "entrance", part };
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
  const entrance = entranceWalkable(x, z);
  if (entrance !== null) return entrance;
  for (const w of plan.wings) {
    const l = toWing(w, x, z);
    // the doorway, through the rotunda wall and the wing's front wall
    if (l.z <= 0.9 && l.z >= -FRONT - MARGIN && Math.abs(l.x) < DOOR_W / 2 - MARGIN) return true;
    if (l.z > -FRONT - MARGIN || l.z < w.endZ + MARGIN) continue;
    if (Math.abs(l.x) > WING_HALF - WALL_CLEAR - MARGIN) continue;
    if (w.arch !== null && Math.abs(l.z - w.arch) < 0.6 + MARGIN && Math.abs(l.x) > WING_HALF - ARCH_PILLAR - MARGIN) return false;
    for (const b of w.bays) {
      const vx = b.side * (WING_HALF - VITRINE_Z);
      if (Math.hypot(l.x - vx, l.z - b.at) < VITRINE_R) return false;
    }
    for (const p of w.props) if (Math.hypot(l.x - p.x, l.z - p.z) < PROP_R + 0.35) return false;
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

/** how far into the building a zone is: the forecourt, the hall, then the rotunda and its wings */
const depth = (z: Zone) => (z.kind === "entrance" ? (z.part === "outside" ? 0 : 1) : 2);

/** the closest the way may pass to the rotunda's centre before it goes round the plinth */
const PLINTH_CLEAR = PLINTH_R + MARGIN + 0.4;

/** A waypoint beside the plinth when the straight way from p to q would run into it, else null. */
function aroundPlinth(p: { x: number; z: number }, q: { x: number; z: number }) {
  if (Math.hypot(p.x, p.z) > ROTUNDA_R || Math.hypot(q.x, q.z) > ROTUNDA_R) return null;
  const dx = q.x - p.x;
  const dz = q.z - p.z;
  const len2 = dx * dx + dz * dz;
  const t = len2 > 0 ? Math.min(1, Math.max(0, -(p.x * dx + p.z * dz) / len2)) : 0;
  const cx = p.x + t * dx;
  const cz = p.z + t * dz;
  const d = Math.hypot(cx, cz);
  if (d >= PLINTH_CLEAR) return null;
  // round the side the way already leans to; straight through the centre, keep to the right
  const len = Math.sqrt(len2) || 1;
  const [ux, uz] = d > 0.05 ? [cx / d, cz / d] : [-dz / len, dx / len];
  return { x: ux * 3.1, z: uz * 3.1 };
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
  if (wa !== wb && wa !== null) {
    door(wa, false);
    door(wa, true);
  }
  // in or out through the building, a doorway at a time
  const [da, db] = [depth(za), depth(zb)];
  for (const [outer, inner] of SPINE.slice(da, db)) points.push(outer, inner);
  for (const [outer, inner] of SPINE.slice(db, da).reverse()) points.push(inner, outer);
  if (wa !== wb && wb !== null) {
    door(wb, true);
    door(wb, false);
  }
  points.push(b);
  // across the rotunda, round its plinth rather than into it
  const out: { x: number; z: number }[] = [];
  let from = a;
  for (const p of points) {
    const via = aroundPlinth(from, p);
    if (via) out.push(via);
    out.push(p);
    from = p;
  }
  return out;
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

/** in the rotunda, by the entrance doorway, facing the bust and Climat & Énergie beyond it */
export const ROTUNDA_POSE: Pose = { x: 0, z: 6.2, yaw: 0, pitch: -0.04 };
/** on the forecourt, looking up at the facade: where the visit starts */
export const ENTRANCE_SPAWN: Pose = { x: 0, z: 35.5, yaw: 0, pitch: 0.12 };
export const SPAWN = ENTRANCE_SPAWN;

export function wingEntrance(w: WingPlan): Pose {
  const p = fromWing(w, 0, -FRONT - 2.2);
  return { x: p.x, z: p.z, yaw: w.yaw, pitch: -0.03 };
}

/** Standing in front of a bay, a little to the left, looking at the picture and its object. */
export function bayView(b: BayPlan): Pose {
  const eye = fromBay(b, ART_X + 0.45, 0, 4.15);
  const look = fromBay(b, ART_X + 0.45, 0, 0);
  // tilted up a little: the year above the picture is in view too
  return { x: eye.x, z: eye.z, yaw: yawTowards(eye.x, eye.z, look.x, look.z), pitch: 0.16 };
}

/* ------------------------------------------------------------------ the coffee counter */

/**
 * The Litha coffee machine (the team's espresso project) on a reception counter, in the rotunda's
 * wall gap on the visitor's left as they come in from the entrance hall (252°, facing MNÉMO's table
 * across the doorway), where a brass vase stood. Its own frame: x along the counter, z out of the
 * wall towards the rotunda's centre.
 */
export const COFFEE_ANGLE = (7 * Math.PI) / 5;
export const COFFEE_R = 8.3;
const coffeeAt = (x: number, z: number, y = 0): [number, number, number] => {
  const s = Math.sin(COFFEE_ANGLE);
  const c = Math.cos(COFFEE_ANGLE);
  return [COFFEE_R * s + x * c - z * s, y, -COFFEE_R * c + x * s + z * c];
};
const coffeeView = coffeeAt(0, 2);

export const COFFEE_STATION: Station = {
  id: "cafe",
  title: "Le Café Litha",
  x: coffeeAt(0, 0)[0],
  z: coffeeAt(0, 0)[2],
  r: 0.9,
  view: { x: coffeeView[0], z: coffeeView[2], yaw: -COFFEE_ANGLE, pitch: -0.12 },
  // the screen takes the left third of the view: the camera stands to the machine's left, facing
  // the wall square on, so the whole machine shows in the right two thirds
  eye: coffeeAt(-0.55, 1.65, 1.58),
  center: coffeeAt(-0.55, 0, 1.4),
  // on a portrait screen the screen is a bottom sheet: look lower, the machine shows above it
  sheetCenter: coffeeAt(-0.3, 0, 0.55),
};

export const STATIONS: Station[] = [MNEMO_STATION, GUIDE_STATION, COFFEE_STATION];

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
