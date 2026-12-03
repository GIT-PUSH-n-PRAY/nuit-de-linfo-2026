// Where everything stands in a museum gallery: one long corridor going away from the visitor
// (towards -z), exhibits alternating on the left and right walls in time order. The archives
// come first; a gateway at "2026 — PRÉSENT" opens onto the observatory.
// Shared by the WebGL scene and its HTML drawer, so the keyboard order matches the walk.
import * as THREE from "three";
import { wingOf, type Wing } from "../lib/era";
import type { Exhibit } from "../lib/types";

export const HALF_WIDTH = 5; // walls at x = ±5
export const HEIGHT = 6.2;
export const STEP = 4.8; // between two stations along the corridor
export const ENTRY_Z = 6; // the entrance wall, behind the visitor
export const EYE = 2.2;
/** Artwork size, 16:10 like the exhibit images */
export const ART_W = 2.6;
export const ART_H = ART_W / 1.6;

export interface Station {
  exhibit: Exhibit;
  wing: Wing;
  /** -1: left wall, 1: right wall */
  side: 1 | -1;
  z: number;
  /** centre height of the framed artwork (higher above a vitrine) */
  artY: number;
}

export interface Segment {
  wing: Wing;
  /** zStart > zEnd: the segment runs away from the entrance */
  zStart: number;
  zEnd: number;
}

export interface MuseumLayout {
  stations: Station[];
  segments: Segment[];
  /** z of the 2026 gateway, when both wings are present */
  threshold: number | null;
  /** the far wall */
  endZ: number;
  /** z positions of the columns along both walls */
  columns: { z: number; wing: Wing }[];
}

export function museumLayout(list: Exhibit[]): MuseumLayout {
  const sorted = [...list].sort((a, b) => a.year - b.year || a.id.localeCompare(b.id));
  const stations: Station[] = [];
  const segments: Segment[] = [];
  let threshold: number | null = null;
  let z = 3.6;
  let segStart = ENTRY_Z;
  let wing: Wing | null = null;

  sorted.forEach((exhibit, i) => {
    const w = wingOf(exhibit.year);
    if (wing && w !== wing) {
      z -= STEP * 0.75;
      threshold = z;
      segments.push({ wing, zStart: segStart, zEnd: z });
      segStart = z;
      z -= STEP * 0.25;
    }
    wing = w;
    z -= STEP;
    stations.push({ exhibit, wing: w, side: i % 2 === 0 ? -1 : 1, z, artY: exhibit.model3d ? 3.25 : 2.55 });
  });
  const endZ = z - STEP * 1.1;
  if (wing) segments.push({ wing, zStart: segStart, zEnd: endZ });

  // a column halfway between neighbouring stations, on both walls, never inside the gateway
  const columns: { z: number; wing: Wing }[] = [];
  const seen = new Set<number>();
  for (const s of stations) {
    for (const cz of [s.z + STEP / 2, s.z - STEP / 2]) {
      const key = Math.round(cz * 10);
      if (seen.has(key) || cz > ENTRY_Z - 0.5 || cz < endZ + 0.5) continue;
      if (threshold !== null && Math.abs(cz - threshold) < 1.4) continue;
      seen.add(key);
      columns.push({ z: cz, wing: wingOf(cz > (threshold ?? -Infinity) ? 2006 : 2046) });
    }
  }
  // without a gateway every column belongs to the single wing
  if (threshold === null && wing) for (const c of columns) c.wing = wing;

  return { stations, segments, threshold, endZ, columns };
}

/** The wing the visitor is standing in at depth z. */
export function wingAt(layout: MuseumLayout, z: number): Wing {
  const seg = layout.segments.find((s) => z <= s.zStart && z >= s.zEnd);
  return seg?.wing ?? layout.segments[z > 0 ? 0 : layout.segments.length - 1]?.wing ?? "archives";
}

/** Where the camera stands to look at one station: across the corridor, slightly towards the entrance. */
export function stationView(s: Station) {
  const lookY = s.exhibit.model3d ? 2.2 : s.artY - 0.15;
  return {
    position: new THREE.Vector3(-s.side * 0.4, EYE + 0.1, s.z + 2.9),
    target: new THREE.Vector3(s.side * (HALF_WIDTH - 1.2), lookY, s.z),
  };
}

/** The walking position at depth z, looking down the corridor. */
export function walkView(z: number) {
  return { position: new THREE.Vector3(0, EYE, z), target: new THREE.Vector3(0, EYE - 0.25, z - 12) };
}

export const OVERVIEW_Z = ENTRY_Z - 2.2;
