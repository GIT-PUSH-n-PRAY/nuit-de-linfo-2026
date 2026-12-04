// What the renderer can afford on this device, and the shadow flags every mesh gets.
import * as THREE from "three";

/** Phones and tablets get the plain renderer: no ambient occlusion, bloom or shadows. */
export const RICH = typeof window === "undefined" || !window.matchMedia?.("(pointer: coarse)").matches;

/**
 * Gallery objects cast shadows (vitrines, models, benches, plants: anything under a group with
 * userData.casts), every opaque surface receives them. Set once per mesh, before it is first
 * compiled or drawn: the flags are part of its shader.
 */
export function flagShadows(o: THREE.Object3D) {
  const m = o as THREE.Mesh;
  if (!m.isMesh || m.userData.shadowed) return;
  m.userData.shadowed = true;
  if (!RICH) return;
  const mat = m.material as THREE.Material;
  if (mat.transparent || (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial) return;
  m.receiveShadow = true;
  let p: THREE.Object3D | null = m;
  while (p && !p.userData.casts) p = p.parent;
  m.castShadow = !!p;
}

/**
 * Glass-like (transmission) materials as plain translucency. three.js renders the whole scene a
 * second time, every frame, as soon as one transmissive material is in view: the lamps' glass and
 * the amber of a model doubled the cost of every room. Inside a vitrine, or high under a ceiling, a
 * translucent material looks the same.
 */
export function withoutTransmission(root: THREE.Object3D) {
  root.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshPhysicalMaterial | undefined;
    if (!m?.isMeshPhysicalMaterial || m.transmission <= 0) return;
    m.opacity = Math.min(m.opacity, 1 - m.transmission * 0.45);
    m.transmission = 0;
    m.transparent = true;
    m.depthWrite = false;
  });
}
