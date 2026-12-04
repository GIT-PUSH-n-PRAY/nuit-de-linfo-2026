// Nova's body: RobotExpressive (Tomás Laulhé, CC0, from the three.js examples), with only the
// animations the tour uses (Idle, Walking, Wave, Yes), meshopt-compressed: 133 KB.
//
// The model is 18 meshes, most of them rigid parts hanging from a bone (a leg, a shoulder...): 18
// draw calls. Here every part becomes skinned to its bone (weight 1) and the parts are merged per
// material, into 3 skinned meshes on one skeleton: 3 draw calls, the same animation.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

export const ROBOT_URL = "/models/guide/robot.glb";
/** Nova's height, in metres: a small guide, at the height of the vitrines */
export const ROBOT_HEIGHT = 1.25;

/** Nova's finishes: the museum's brass for the body, a dark steel for the joints, the black visor */
const FINISHES: Record<string, THREE.MeshStandardMaterialParameters> = {
  Main: { color: "#c9a25e", metalness: 0.65, roughness: 0.32 },
  Grey: { color: "#4a4f57", metalness: 0.55, roughness: 0.45 },
  Black: { color: "#0c0d10", metalness: 0.2, roughness: 0.25 },
};

export interface RobotModel {
  root: THREE.Object3D;
  /** what the merge created, to dispose with the component */
  dispose: () => void;
}

const v = new THREE.Vector3();
const n = new THREE.Vector3();
const m4 = new THREE.Matrix4();
const n3 = new THREE.Matrix3();

/** Position, normal, skin index and weight of one part, in the model's space at rest. */
function bakePart(mesh: THREE.Mesh, bones: THREE.Bone[]): THREE.BufferGeometry | null {
  const src = mesh.geometry;
  const pos = src.getAttribute("position");
  const nor = src.getAttribute("normal");
  if (!pos || !nor) return null;
  const count = pos.count;
  const position = new Float32Array(count * 3);
  const normal = new Float32Array(count * 3);
  const skinIndex = new Uint16Array(count * 4);
  const skinWeight = new Float32Array(count * 4);
  const skinned = (mesh as THREE.SkinnedMesh).isSkinnedMesh ? (mesh as THREE.SkinnedMesh) : null;

  if (skinned) {
    const si = src.getAttribute("skinIndex");
    const sw = src.getAttribute("skinWeight");
    const own = skinned.skeleton.bones;
    for (let i = 0; i < count; i++) {
      // where the vertex is at rest (the skeleton's current pose), in the model's space
      skinned.getVertexPosition(i, v).applyMatrix4(skinned.matrixWorld);
      position.set([v.x, v.y, v.z], i * 3);
      // the normal turns with the bone that weighs the most on the vertex
      let best = 0;
      for (let k = 1; k < 4; k++) if (sw.getComponent(i, k) > sw.getComponent(i, best)) best = k;
      const bone = own[si.getComponent(i, best)];
      if (bone) {
        m4.multiplyMatrices(bone.matrixWorld, skinned.skeleton.boneInverses[si.getComponent(i, best)] ?? m4.identity());
        n3.getNormalMatrix(m4);
      } else n3.identity();
      n.fromBufferAttribute(nor, i).applyMatrix3(n3).normalize();
      normal.set([n.x, n.y, n.z], i * 3);
      for (let k = 0; k < 4; k++) {
        const b = own[si.getComponent(i, k)];
        const idx = b ? bones.indexOf(b) : -1;
        skinIndex[i * 4 + k] = Math.max(0, idx);
        skinWeight[i * 4 + k] = idx >= 0 ? sw.getComponent(i, k) : 0;
      }
    }
  } else {
    // a rigid part follows the nearest bone above it
    let p: THREE.Object3D | null = mesh.parent;
    while (p && !bones.includes(p as THREE.Bone)) p = p.parent;
    if (!p) return null;
    const idx = bones.indexOf(p as THREE.Bone);
    n3.getNormalMatrix(mesh.matrixWorld);
    for (let i = 0; i < count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      position.set([v.x, v.y, v.z], i * 3);
      n.fromBufferAttribute(nor, i).applyMatrix3(n3).normalize();
      normal.set([n.x, n.y, n.z], i * 3);
      skinIndex[i * 4] = idx;
      skinWeight[i * 4] = 1;
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute("position", new THREE.BufferAttribute(position, 3));
  g.setAttribute("normal", new THREE.BufferAttribute(normal, 3));
  g.setAttribute("skinIndex", new THREE.BufferAttribute(skinIndex, 4));
  g.setAttribute("skinWeight", new THREE.BufferAttribute(skinWeight, 4));
  if (src.index) g.setIndex(Array.from(src.index.array as ArrayLike<number>));
  else g.setIndex(Array.from({ length: count }, (_, i) => i));
  return g;
}

/**
 * Merges a cloned robot (at rest, not yet placed in a scene) into one skinned mesh per material,
 * scaled to ROBOT_HEIGHT, its feet at y = 0. Parts that cannot be merged are left as they are.
 */
export function prepareRobot(clone: THREE.Object3D): RobotModel {
  const root = new THREE.Group();
  root.name = "guide:robot";
  root.add(clone);
  clone.updateMatrixWorld(true);

  let source: THREE.Skeleton | null = null;
  const parts: THREE.Mesh[] = [];
  clone.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    parts.push(m);
    if ((m as THREE.SkinnedMesh).isSkinnedMesh && !source) source = (m as THREE.SkinnedMesh).skeleton;
  });
  const created: { dispose: () => void }[] = [];
  const skel = source as THREE.Skeleton | null;
  if (skel) {
    const bones = skel.bones;
    const byMaterial = new Map<string, THREE.BufferGeometry[]>();
    const merged: THREE.Mesh[] = [];
    for (const m of parts) {
      const mat = m.material as THREE.Material;
      const g = bakePart(m, bones);
      if (!g) continue;
      const list = byMaterial.get(mat.name) ?? [];
      list.push(g);
      byMaterial.set(mat.name, list);
      merged.push(m);
    }
    for (const m of merged) m.removeFromParent();
    // the skeleton's inverses at rest: the merged geometry is in the model's space at rest
    const skeleton = new THREE.Skeleton(bones);
    for (const [name, list] of byMaterial) {
      const geometry = mergeGeometries(list);
      for (const g of list) g.dispose();
      if (!geometry) continue;
      const material = new THREE.MeshStandardMaterial({ name, ...(FINISHES[name] ?? FINISHES.Main) });
      const mesh = new THREE.SkinnedMesh(geometry, material);
      mesh.name = `guide:robot:${name}`;
      // skinned bounds would be computed on the CPU from the pose: Nova is small, always drawn
      mesh.frustumCulled = false;
      clone.add(mesh);
      mesh.bind(skeleton, new THREE.Matrix4());
      created.push(geometry, material);
    }
  }

  // feet on the floor, ROBOT_HEIGHT tall, facing +z
  const box = new THREE.Box3().setFromObject(clone, true);
  const h = Math.max(box.max.y - box.min.y, 1e-6);
  const s = ROBOT_HEIGHT / h;
  clone.scale.multiplyScalar(s);
  clone.position.y -= box.min.y * s;
  return { root, dispose: () => created.forEach((c) => c.dispose()) };
}
