// The GPU upload queue: textures go to the GPU a couple per frame (see Warmup and Prepared), never
// dozens in one frame.
import type { RootState } from "@react-three/fiber";
import type * as THREE from "three";

type Renderer = RootState["gl"];

const pending: { tex: THREE.Texture; done: () => void }[] = [];

const uploaded = (gl: Renderer, t: THREE.Texture) => !!(gl.properties.get(t) as { __webglTexture?: unknown }).__webglTexture;

/** Queues a texture for upload; resolves once it is on the GPU. */
export function upload(gl: Renderer, tex: THREE.Texture): Promise<void> {
  if (!tex.image || uploaded(gl, tex)) return Promise.resolve();
  return new Promise((done) => pending.push({ tex, done }));
}

/** Uploads up to `n` queued textures: called once per frame (see Warmup). */
export function uploadSome(gl: Renderer, n: number) {
  for (let i = 0; i < n && pending.length; i++) {
    const p = pending.shift();
    if (!p) break;
    if (p.tex.image && !uploaded(gl, p.tex)) gl.initTexture(p.tex);
    p.done();
  }
}

/** Every texture of the materials under an object. */
export function texturesOf(root: THREE.Object3D, out = new Set<THREE.Texture>()) {
  root.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh) return;
    for (const mat of Array.isArray(m.material) ? m.material : [m.material]) {
      for (const v of Object.values(mat)) if ((v as THREE.Texture | null)?.isTexture) out.add(v as THREE.Texture);
    }
  });
  return out;
}

