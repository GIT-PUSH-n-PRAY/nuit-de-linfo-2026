import { afterEach, describe, expect, it } from "vitest";
import * as THREE from "three";
import { DETAIL_LAYER, detailCounts, flagDetail, resetDetails, TEXT_RANGE, updateDetails } from "./detail";

afterEach(resetDetails);

const fakeText = (fontSize: number, z: number) => {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshBasicMaterial({ transparent: true })) as unknown as THREE.Mesh & { text: string; fontSize: number };
  m.text = "1999";
  m.fontSize = fontSize;
  m.position.z = z;
  new THREE.Group().add(m);
  m.updateMatrixWorld();
  return m;
};

describe("details", () => {
  it("puts texts and see-through overlays on the details layer, not opaque meshes", () => {
    const opaque = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshStandardMaterial());
    const glass = new THREE.Mesh(new THREE.PlaneGeometry(), new THREE.MeshPhysicalMaterial({ transparent: true, side: THREE.DoubleSide }));
    const t = fakeText(0.1, 0);
    [opaque, glass, t].forEach(flagDetail);
    expect(opaque.layers.isEnabled(0)).toBe(true);
    expect(glass.layers.mask).toBe(1 << DETAIL_LAYER);
    expect(t.layers.mask).toBe(1 << DETAIL_LAYER);
    // one pass for double-sided glass: no back-face shader compiled on first sight
    expect((glass.material as THREE.Material).forceSinglePass).toBe(true);
    expect(detailCounts()).toEqual({ texts: 1, faders: 2 });
  });

  it("hides a text out of reading range and shows it again on approach", () => {
    const t = fakeText(0.1, 0);
    flagDetail(t);
    updateDetails(new THREE.Vector3(0, 0, 0.1 * TEXT_RANGE + 1));
    expect(t.visible).toBe(false);
    updateDetails(new THREE.Vector3(0, 0, 2));
    expect(t.visible).toBe(true);
  });

  it("does not draw an overlay faded to nothing", () => {
    const ring = new THREE.Mesh(new THREE.RingGeometry(), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0 }));
    flagDetail(ring);
    updateDetails(new THREE.Vector3());
    expect((ring.material as THREE.Material).visible).toBe(false);
    (ring.material as THREE.Material).opacity = 0.5;
    updateDetails(new THREE.Vector3());
    expect((ring.material as THREE.Material).visible).toBe(true);
  });
});
