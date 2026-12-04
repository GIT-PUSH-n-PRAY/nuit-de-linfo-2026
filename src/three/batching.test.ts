import { describe, expect, it } from "vitest";
import * as THREE from "three";
import { batchStatic, shownMeshes, signature } from "./batching";

const box = (material: THREE.Material, x: number) => {
  const m = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), material);
  m.position.x = x;
  return m;
};

describe("batchStatic", () => {
  it("merges meshes that look the same into one draw, keeps the rest", () => {
    const root = new THREE.Group();
    const stone = () => new THREE.MeshStandardMaterial({ color: "#ccbbaa", roughness: 0.7 });
    root.add(box(stone(), 0), box(stone(), 2), box(stone(), 4), box(new THREE.MeshStandardMaterial({ color: "#000000" }), 6));
    const before = shownMeshes(root);
    const b = batchStatic(root);
    expect(b.merged).toBe(1);
    expect(b.meshes).toBe(3);
    const drawn = root.children.filter((o) => o.visible);
    expect(drawn).toHaveLength(2); // the merged stone and the black box
    expect(shownMeshes(root)).toBe(before); // hidden originals still count: no re-batch loop
    b();
    expect(root.children.filter((o) => o.visible)).toHaveLength(4);
    expect(root.children).toHaveLength(4);
  });

  it("copies quantized (normalized integer) positions as floats, so models are not squashed", () => {
    const root = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial();
    for (const x of [5, 9]) {
      const g = new THREE.BufferGeometry();
      g.setAttribute("position", new THREE.BufferAttribute(new Int16Array([0, 0, 0, 32767, 0, 0, 0, 32767, 0]), 3, true));
      g.setAttribute("normal", new THREE.BufferAttribute(new Int8Array([0, 0, 127, 0, 0, 127, 0, 0, 127]), 3, true));
      g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(6), 2));
      const m = new THREE.Mesh(g, mat);
      m.position.x = x;
      m.scale.setScalar(2);
      root.add(m);
    }
    batchStatic(root);
    const merged = root.children.find((o) => o.userData.merged) as THREE.Mesh;
    merged.geometry.computeBoundingBox();
    expect(merged.geometry.boundingBox?.min.x).toBeCloseTo(5);
    expect(merged.geometry.boundingBox?.max.x).toBeCloseTo(11, 3);
  });

  it("dissolves a bucket whose member moved, and leaves texts and noBatch groups alone", () => {
    const root = new THREE.Group();
    const mat = new THREE.MeshBasicMaterial({ color: "#123456" });
    const a = box(mat, 0);
    const c = box(mat, 2);
    const kept = new THREE.Group();
    kept.userData.noBatch = true;
    kept.add(box(mat, 4), box(mat, 6));
    root.add(a, c, kept);
    const b = batchStatic(root);
    expect(b.meshes).toBe(2);
    a.position.y = 1;
    a.updateMatrixWorld();
    expect(b.check()).toBe(1);
    expect(a.visible && c.visible).toBe(true);
  });

  it("tells apart materials with different maps", () => {
    const t1 = new THREE.Texture();
    const t2 = new THREE.Texture();
    expect(signature(new THREE.MeshStandardMaterial({ normalMap: t1 }))).not.toBe(signature(new THREE.MeshStandardMaterial({ normalMap: t2 })));
    expect(signature(new THREE.MeshStandardMaterial({ map: t1 }))).toBe(signature(new THREE.MeshStandardMaterial({ map: t1 })));
  });
});
