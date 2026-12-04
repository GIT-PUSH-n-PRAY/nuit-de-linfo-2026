// Geometry whose UVs are in metres / tile size, so one texture set tiles at the same real-world
// scale on a 3 m column and on a 40 m wall (textures use RepeatWrapping with repeat 1).
import * as THREE from "three";

export function tiledPlane(w: number, h: number, tile: number) {
  // greenskill-ok GS-3D-05: returns geometries owned by the caller
  const g = new THREE.PlaneGeometry(w, h);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * w) / tile, (uv.getY(i) * h) / tile);
  return g;
}

/** BoxGeometry faces are px, nx, py, ny, pz, nz, four vertices each. */
export function tiledBox(w: number, h: number, d: number, tile: number) {
  const g = new THREE.BoxGeometry(w, h, d);
  const uv = g.attributes.uv as THREE.BufferAttribute;
  const faces: [number, number][] = [
    [d, h],
    [d, h],
    [w, d],
    [w, d],
    [w, h],
    [w, h],
  ];
  faces.forEach(([fu, fv], f) => {
    for (let k = 0; k < 4; k++) {
      const i = f * 4 + k;
      uv.setXY(i, (uv.getX(i) * fu) / tile, (uv.getY(i) * fv) / tile);
    }
  });
  return g;
}
