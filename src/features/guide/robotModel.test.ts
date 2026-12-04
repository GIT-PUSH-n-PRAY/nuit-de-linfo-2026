// Nova's body (prepareRobot): the model's parts merged into one skinned mesh per finish, on one
// skeleton, scaled to the guide's height with its feet on the floor. Checked on a small synthetic
// robot: a skeleton, one skinned part, rigid parts hanging from bones, and parts that cannot merge.
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { prepareRobot, ROBOT_HEIGHT } from "./robotModel";

const material = (name: string) => new THREE.MeshStandardMaterial({ name });

/** a box whose vertices all hang from bone 0 (of the given skeleton) */
function skinnedBox(skeleton: THREE.Skeleton) {
  const geometry = new THREE.BoxGeometry(1, 1, 1);
  const count = geometry.getAttribute("position").count;
  geometry.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(new Array(count * 4).fill(0), 4));
  geometry.setAttribute("skinWeight", new THREE.Float32BufferAttribute(Array.from({ length: count * 4 }, (_, i) => (i % 4 === 0 ? 1 : 0)), 4));
  const mesh = new THREE.SkinnedMesh(geometry, material("Main"));
  mesh.bind(skeleton);
  return mesh;
}

/** a robot whose feet are below the floor (its torso box is centred on the origin): hips → chest → head, a skinned torso, rigid limbs */
function robot() {
  const hips = new THREE.Bone();
  const chest = new THREE.Bone();
  chest.position.y = 1;
  const head = new THREE.Bone();
  head.position.y = 1;
  hips.add(chest);
  chest.add(head);
  const clone = new THREE.Group();
  clone.add(hips);
  clone.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton([hips, chest, head]);

  clone.add(skinnedBox(skeleton));
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1, 0.2), material("Grey"));
  chest.add(arm);
  const visor = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.2, 0.1), material("Black"));
  visor.position.y = 0.4;
  head.add(visor);
  const indexed = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.3, 0.3).toNonIndexed(), material("Main")); // no index
  head.add(indexed);
  const loose = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), material("Main")); // under no bone
  clone.add(loose);
  const flat = new THREE.Mesh(new THREE.BufferGeometry(), material("Main")); // no normals
  flat.geometry.setAttribute("position", new THREE.Float32BufferAttribute([0, 0, 0, 1, 0, 0, 0, 1, 0], 3));
  head.add(flat);
  return { clone, loose, flat, bones: skeleton.bones };
}

const meshes = (root: THREE.Object3D) => {
  const out: THREE.Mesh[] = [];
  root.traverse((o) => (o as THREE.Mesh).isMesh && out.push(o as THREE.Mesh));
  return out;
};

describe("prepareRobot", () => {
  it("merges the parts into one skinned mesh per finish, on the model's skeleton", () => {
    const { clone, loose, flat, bones } = robot();
    const { root } = prepareRobot(clone);
    expect(root.name).toBe("guide:robot");
    const merged = meshes(root).filter((m) => m.name.startsWith("guide:robot:"));
    expect(merged.map((m) => m.name).sort()).toEqual(["guide:robot:Black", "guide:robot:Grey", "guide:robot:Main"]);
    for (const m of merged) {
      expect((m as THREE.SkinnedMesh).isSkinnedMesh).toBe(true);
      expect((m as THREE.SkinnedMesh).skeleton.bones).toEqual(bones);
      expect(m.frustumCulled).toBe(false);
    }
    // the museum's finishes: brass body, steel joints, black visor
    const main = merged.find((m) => m.name.endsWith("Main"))!.material as THREE.MeshStandardMaterial;
    expect(main.color.getHexString()).toBe(new THREE.Color("#c9a25e").getHexString());
    // a part under no bone, or without normals, stays as it was
    expect(loose.parent).not.toBeNull();
    expect(flat.parent).not.toBeNull();
    expect(meshes(root)).toHaveLength(merged.length + 2);
  });

  it("weighs every vertex of a rigid part on the bone it hangs from", () => {
    const { clone, bones } = robot();
    const { root } = prepareRobot(clone);
    const grey = meshes(root).find((m) => m.name === "guide:robot:Grey")!;
    const index = grey.geometry.getAttribute("skinIndex");
    const weight = grey.geometry.getAttribute("skinWeight");
    for (let i = 0; i < index.count; i++) {
      expect(index.getX(i)).toBe(bones.indexOf(bones[1]!)); // the chest
      expect(weight.getX(i)).toBe(1);
    }
  });

  it("stands the robot on the floor at the guide's height", () => {
    const { clone } = robot();
    const { root } = prepareRobot(clone);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root, true);
    expect(box.min.y).toBeCloseTo(0, 5);
    expect(box.max.y - box.min.y).toBeCloseTo(ROBOT_HEIGHT, 5);
  });

  it("frees what it created, and only that", () => {
    const { clone } = robot();
    const { root, dispose } = prepareRobot(clone);
    const merged = meshes(root).filter((m) => m.name.startsWith("guide:robot:"));
    const spies = merged.flatMap((m) => [vi.spyOn(m.geometry, "dispose"), vi.spyOn(m.material as THREE.Material, "dispose")]);
    dispose();
    for (const s of spies) expect(s).toHaveBeenCalledOnce();
  });

  it("leaves a model without a skeleton as it is, only scaled", () => {
    const clone = new THREE.Group();
    const statue = new THREE.Mesh(new THREE.BoxGeometry(1, 5, 1), material("Main"));
    clone.add(statue);
    const { root } = prepareRobot(clone);
    expect(statue.parent).toBe(clone);
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    expect(box.max.y - box.min.y).toBeCloseTo(ROBOT_HEIGHT);
    expect(box.min.y).toBeCloseTo(0);
  });
});
