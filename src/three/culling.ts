// Portal culling for the rotunda. From the rotunda a wing is only seen through its doorway: a wing
// whose doorway (with its stone frame and lintel) is out of view is not drawn at all, and within a
// wing in view, a bay is drawn only if it can be seen through the opening. Nothing visible changes:
// what is skipped is hidden behind the rotunda's wall. From the rotunda this draws one or two rooms
// instead of five, and a few bays instead of twenty.
import * as THREE from "three";
import { DOOR_H, DOOR_W, ENTRANCE, FRONT, ROTUNDA_R, VITRINE_R, VITRINE_Z, type BayPlan, type WingPlan } from "./museumPlan";

/** the doorway seen from the rotunda: the opening, its jambs, architraves and the carved lintel */
const FRAME = { halfW: 4.5, top: DOOR_H + 2.2, front: 0.9, back: -FRONT - 0.1 };

/** a box around everything a bay holds (bay frame): its picture, year, label, vitrine and pools of light */
const BAY_BOX = { x: [-2.3, 2.35], y: [0, 5.4], z: [0, VITRINE_Z + VITRINE_R + 0.3] } as const;

/** closer to the doorway than this, the camera sees through it at every angle */
const NEAR_DOOR = 0.6;


export interface Portal {
  /** the doorway and its frame, in world space */
  frame: THREE.Box3;
  /** the four corners of the opening, in world space, going round */
  opening: [THREE.Vector3, THREE.Vector3, THREE.Vector3, THREE.Vector3];
  /** a point well inside the wing, seen through the middle of the opening */
  inside: THREE.Vector3;
  /** the plane of the opening, its normal pointing into the wing */
  plane: THREE.Plane;
}

export function portalOf(w: WingPlan): Portal {
  return doorPortal(w.matrix, DOOR_W / 2, DOOR_H, FRAME);
}

/**
 * A doorway as a portal, in the frame `matrix` (a wing's: x across, the opening at z = 0, -z the side
 * it leads into): half the opening's width, its height, and the box round its frame.
 */
export function doorPortal(matrix: THREE.Matrix4, half: number, height: number, box: typeof FRAME): Portal {
  const at = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z).applyMatrix4(matrix);
  const frame = new THREE.Box3();
  for (const x of [-box.halfW, box.halfW]) for (const y of [0, box.top]) for (const z of [box.front, box.back]) frame.expandByPoint(at(x, y, z));
  const opening: Portal["opening"] = [at(-half, 0, 0), at(half, 0, 0), at(half, height, 0), at(-half, height, 0)];
  const inside = at(0, height / 2, -6);
  const plane = new THREE.Plane().setFromCoplanarPoints(opening[0], opening[1], opening[2]);
  if (plane.distanceToPoint(inside) < 0) plane.negate();
  return { frame, opening, inside, plane };
}

/**
 * The entrance's doorway into the rotunda, seen from the entrance: what of the rotunda and its wings
 * shows through it (its frame faces the hall, the rotunda is its inside).
 */
export function entrancePortal(): Portal {
  const matrix = new THREE.Matrix4().makeTranslation(0, 0, ROTUNDA_R);
  return doorPortal(matrix, ENTRANCE.neckHalf, ENTRANCE.neckH, { halfW: 2.4, top: ENTRANCE.neckH + 1.8, front: 1.2, back: -0.6 });
}

/** The eight corners of a box. */
export function boxCorners(b: THREE.Box3): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (const x of [b.min.x, b.max.x]) for (const y of [b.min.y, b.max.y]) for (const z of [b.min.z, b.max.z]) out.push(new THREE.Vector3(x, y, z));
  return out;
}

/** The eight world-space corners of the box around a bay (see BAY_BOX). */
export function bayCorners(b: BayPlan): THREE.Vector3[] {
  const out: THREE.Vector3[] = [];
  for (const x of BAY_BOX.x) for (const y of BAY_BOX.y) for (const z of BAY_BOX.z) out.push(new THREE.Vector3(x, y, z).applyMatrix4(b.matrix));
  return out;
}

/**
 * The planes through the eye and each edge of the opening, normals inward: what lies inside all four
 * is what the eye can see through the doorway. Null when the eye is in or past the doorway.
 */
export function throughPortal(eye: THREE.Vector3, p: Portal): THREE.Plane[] | null {
  if (p.plane.distanceToPoint(eye) > -NEAR_DOOR) return null;
  // a point surely seen through the opening: beyond its centre, on the line of sight
  const centre = p.opening.reduce((c, v) => c.add(v), new THREE.Vector3()).multiplyScalar(0.25);
  const seen = centre.clone().add(centre.clone().sub(eye).normalize().multiplyScalar(2));
  const planes: THREE.Plane[] = [];
  p.opening.forEach((a, i) => {
    const b = p.opening[(i + 1) % 4] ?? a;
    const plane = new THREE.Plane().setFromCoplanarPoints(eye, a, b);
    if (plane.distanceToPoint(seen) < 0) plane.negate();
    planes.push(plane);
  });
  return planes;
}

/** Whether any part of a box (its corners) can be seen through the opening: conservative, never hides what shows. */
export const seenThrough = (planes: THREE.Plane[] | null, corners: THREE.Vector3[]) =>
  planes === null || planes.every((pl) => corners.some((c) => pl.distanceToPoint(c) >= 0));
