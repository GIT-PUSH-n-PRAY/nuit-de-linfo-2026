// Where each exhibit stands in the observatory hall, shared by the scene and its HTML drawer.
import * as THREE from "three";
import { exhibits } from "../lib/exhibits";
import { rooms } from "../lib/rooms";
import type { Exhibit } from "../lib/types";

export const MODEL_URL = "/models/hall.glb";
export const R = 10;
const EYE = 1.7;
export const IMG_Y = 2.25;

/** Exhibits that have a place in the hall, in room order then slot order. */
export const hallExhibits = rooms.flatMap((r) =>
  exhibits
    .filter((e) => e.room === r.id && e.hallSlot)
    .sort((a, b) => (a.hallSlot ?? "").localeCompare(b.hallSlot ?? "")),
);

export interface Slot {
  exhibit: Exhibit;
  position: THREE.Vector3;
  /** horizontal direction the hologram faces (towards the centre) */
  facing: THREE.Vector3;
}

/** Angle of each universe around the circle; the entrance (camera side, +z) stays open. */
export const roomAngle = (i: number) => Math.PI + (i - 2) * 0.98;

export function proceduralSlots(): Slot[] {
  return rooms.flatMap((room, ri) => {
    const list = hallExhibits.filter((e) => e.room === room.id);
    return list.map((exhibit, j) => {
      const a = roomAngle(ri) + (j - (list.length - 1) / 2) * 0.29;
      const position = new THREE.Vector3(Math.sin(a) * R, IMG_Y, Math.cos(a) * R);
      return { exhibit, position, facing: new THREE.Vector3(-Math.sin(a), 0, -Math.cos(a)) };
    });
  });
}

export function cameraFor(slot: Slot) {
  return {
    position: slot.position.clone().addScaledVector(slot.facing, 4.4).setY(EYE + 0.4),
    target: slot.position.clone(),
  };
}

export const OVERVIEW = { position: new THREE.Vector3(0, 6.5, 17), target: new THREE.Vector3(0, 1.6, -1) };
