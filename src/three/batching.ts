// Merges the static meshes of a subtree that look the same (same material settings) into one mesh
// each: a wing's thirty wall panels, its beams and skirting boards become a few draw calls.
// Ported from the portfolio's StaticBatch (docs/PERF.md there: 241 → 139 draw calls, identical frames).
//
// The originals stay in the tree, hidden: React keeps owning them and they still take pointer events
// (three's raycaster ignores `visible`). Instanced, skinned, multi-material and mirrored meshes,
// troika texts and meshes marked `userData.noBatch` (or under such a group) are left alone.
// Self-correcting: `check()` dissolves a bucket whose member moved, changed material, was hidden,
// shown again by its own code or unmounted.
import * as THREE from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";

type AnyMaterial = THREE.Material & Record<string, unknown>;

const MAPS = ["map", "normalMap", "roughnessMap", "metalnessMap", "emissiveMap", "aoMap", "alphaMap", "lightMap", "bumpMap", "envMap", "clearcoatMap", "specularMap"] as const;
const SCALARS = [
  "emissiveIntensity",
  "roughness",
  "metalness",
  "envMapIntensity",
  "clearcoat",
  "clearcoatRoughness",
  "sheen",
  "transmission",
  "ior",
  "specularIntensity",
  "reflectivity",
  "aoMapIntensity",
  "toneMapped",
  "vertexColors",
  "flatShading",
  "wireframe",
  "fog",
  "polygonOffset",
  "polygonOffsetFactor",
  "polygonOffsetUnits",
  "colorWrite",
] as const;

const hex = (c: unknown) => (c instanceof THREE.Color ? c.getHexString() : "");
const uuid = (t: unknown) => (t && typeof t === "object" && "uuid" in t ? String((t as { uuid: string }).uuid) : "");

/** Material settings that must match for two meshes to share one draw call. */
export function signature(material: THREE.Material): string {
  const m = material as AnyMaterial;
  // custom shaders: only the very same material (uniforms are not compared)
  if ((m as unknown as THREE.ShaderMaterial).isShaderMaterial || m.onBeforeCompile !== THREE.Material.prototype.onBeforeCompile) return `uuid:${m.uuid}`;
  const n = (m as unknown as { normalScale?: THREE.Vector2 }).normalScale;
  return [
    m.type,
    hex(m.color),
    hex(m.emissive),
    hex(m.sheenColor),
    ...MAPS.map((k) => uuid(m[k])),
    ...SCALARS.map((k) => String(m[k])),
    n ? `${n.x},${n.y}` : "",
    m.transparent,
    m.opacity,
    m.side,
    m.depthWrite,
    m.depthTest,
    m.alphaTest,
    m.blending,
  ].join("|");
}

function excluded(mesh: THREE.Mesh, root: THREE.Object3D) {
  const m = mesh as THREE.Mesh & { isInstancedMesh?: boolean; isSkinnedMesh?: boolean; text?: unknown };
  if (!m.isMesh || m.isInstancedMesh || m.isSkinnedMesh || m.text !== undefined) return true;
  if ((m.geometry as THREE.BufferGeometry & { isInstancedBufferGeometry?: boolean }).isInstancedBufferGeometry) return true;
  if (Array.isArray(m.material) || m.morphTargetInfluences?.length) return true;
  for (let p: THREE.Object3D | null = m; p && p !== root; p = p.parent) if (p.userData.noBatch) return true;
  return false;
}

/**
 * A plain float copy of an attribute. Compressed models (meshopt, KHR_mesh_quantization) store
 * positions as normalized 16-bit integers scaled by their node: moved into the room's metres, values
 * past ±1 would be clamped and the model squashed. Interleaved attributes are copied out too.
 */
function toFloat(a: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) {
  const n = a.count;
  const size = a.itemSize;
  const out = new Float32Array(n * size);
  for (let i = 0; i < n; i++) for (let c = 0; c < size; c++) out[i * size + c] = a.getComponent(i, c);
  return new THREE.BufferAttribute(out, size);
}

/** Geometry in the batch root's space, with the attributes this bucket keeps. */
function prepared(mesh: THREE.Mesh, toRoot: THREE.Matrix4, keep: readonly string[]): THREE.BufferGeometry | null {
  const src = mesh.geometry;
  if (!src.attributes.position || !src.attributes.normal) return null;
  const g = new THREE.BufferGeometry();
  for (const k of keep) {
    const a = src.attributes[k];
    if (!a) {
      g.dispose();
      return null;
    }
    g.setAttribute(k, toFloat(a));
  }
  if (src.index) g.setIndex(src.index.clone());
  const m = new THREE.Matrix4().multiplyMatrices(toRoot, mesh.matrixWorld);
  // mirrored transforms flip the winding: leave those meshes alone
  if (m.determinant() < 0) {
    g.dispose();
    return null;
  }
  g.applyMatrix4(m);
  return g;
}

/** Undo (call it), `check()` to dissolve buckets whose originals changed, and the counts. */
export type Batch = (() => void) & { check: () => number; merged: number; meshes: number };

/** Walks what is drawn: visible objects, and the originals this batch hid. */
function walkShown(o: THREE.Object3D, visit: (o: THREE.Object3D) => void) {
  if (!o.visible && !o.userData.batched) return;
  visit(o);
  for (const c of o.children) walkShown(c, visit);
}

/** How many meshes of the subtree are drawn or merged: when it changes, the batch is redone. */
export function shownMeshes(root: THREE.Object3D) {
  let n = 0;
  walkShown(root, (o) => {
    if ((o as THREE.Mesh).isMesh && !o.userData.merged) n++;
  });
  return n;
}

export function batchStatic(root: THREE.Object3D): Batch {
  root.updateWorldMatrix(true, true);
  const toRoot = new THREE.Matrix4().copy(root.matrixWorld).invert();

  type Bucket = { material: THREE.Material; keep: readonly string[]; meshes: THREE.Mesh[]; geos: THREE.BufferGeometry[] };
  const buckets = new Map<string, Bucket>();
  walkShown(root, (o) => {
    const mesh = o as THREE.Mesh;
    if (!mesh.isMesh || mesh.userData.merged || mesh.userData.batched || excluded(mesh, root)) return;
    const material = mesh.material as THREE.Material;
    const attrs = mesh.geometry.attributes;
    const keep = ["position", "normal", "uv", ...((material as AnyMaterial).vertexColors && attrs.color ? ["color"] : []), ...(attrs.tangent ? ["tangent"] : [])];
    const geo = prepared(mesh, toRoot, keep);
    if (!geo) return;
    const key = [signature(material), mesh.castShadow, mesh.receiveShadow, mesh.renderOrder, mesh.layers.mask, mesh.frustumCulled, keep.join(","), geo.index ? "i" : "n"].join("#");
    let b = buckets.get(key);
    if (!b) buckets.set(key, (b = { material, keep, meshes: [], geos: [] }));
    b.meshes.push(mesh);
    b.geos.push(geo);
  });

  type Live = { merged: THREE.Mesh; members: { mesh: THREE.Mesh; sig: string; local: number[] }[] };
  const live: Live[] = [];
  let meshes = 0;
  for (const b of buckets.values()) {
    if (b.meshes.length < 2) {
      b.geos.forEach((x) => x.dispose());
      continue;
    }
    const geo = mergeGeometries(b.geos, false);
    b.geos.forEach((x) => x.dispose());
    if (!geo) continue;
    geo.computeBoundingSphere();
    geo.computeBoundingBox();
    const first = b.meshes[0] as THREE.Mesh;
    const m = new THREE.Mesh(geo, b.material);
    m.castShadow = first.castShadow;
    m.receiveShadow = first.receiveShadow;
    m.renderOrder = first.renderOrder;
    m.layers.mask = first.layers.mask;
    m.frustumCulled = first.frustumCulled;
    m.raycast = () => {}; // drawn only: the originals stay the scene's real objects
    m.matrixAutoUpdate = false;
    m.userData.merged = true;
    m.userData.shadowed = true; // its flags are its members' (see flagShadows)
    root.add(m);
    m.updateMatrixWorld();
    live.push({
      merged: m,
      members: b.meshes.map((x) => ({ mesh: x, sig: signature(x.material as THREE.Material), local: new THREE.Matrix4().multiplyMatrices(toRoot, x.matrixWorld).toArray() })),
    });
    for (const x of b.meshes) {
      x.visible = false;
      x.userData.batched = true;
    }
    meshes += b.meshes.length;
  }

  const dissolve = (l: Live) => {
    root.remove(l.merged);
    l.merged.geometry.dispose();
    for (const { mesh } of l.members) {
      mesh.visible = true;
      mesh.userData.batched = false;
    }
  };

  const inv = new THREE.Matrix4();
  const rel = new THREE.Matrix4();
  /** Still the same static mesh, still drawn only through the merged copy? (`inv` = root⁻¹) */
  const unchanged = (x: Live["members"][number]) => {
    const { mesh } = x;
    if (mesh.visible) return false; // its own code showed it again
    for (let p = mesh.parent; p !== root; p = p.parent) if (!p || !p.visible) return false; // unmounted, or a parent hidden
    if (Array.isArray(mesh.material) || signature(mesh.material) !== x.sig) return false;
    // relative to the batch root: the whole batch may move, its parts must not
    const e = rel.multiplyMatrices(inv, mesh.matrixWorld).elements;
    for (let i = 0; i < 16; i++) if (Math.abs((e[i] ?? 0) - (x.local[i] ?? 0)) > 1e-4) return false;
    return true;
  };

  const batch = Object.assign(
    () => {
      for (const l of live.splice(0)) dissolve(l);
      batch.merged = 0;
      batch.meshes = 0;
    },
    {
      merged: live.length,
      meshes,
      check: () => {
        let gone = 0;
        inv.copy(root.matrixWorld).invert();
        for (let i = live.length - 1; i >= 0; i--) {
          const l = live[i] as Live;
          if (l.members.every(unchanged)) continue;
          dissolve(l);
          live.splice(i, 1);
          batch.meshes -= l.members.length;
          gone++;
        }
        batch.merged = live.length;
        return gone;
      },
    },
  );
  return batch;
}
