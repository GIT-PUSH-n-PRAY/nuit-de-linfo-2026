// The GPU upload queue: textures go to the GPU a couple per frame (see Warmup and Prepared), never
// dozens in one frame.
import type { RootState } from "@react-three/fiber";
import type * as THREE from "three";

type Renderer = RootState["gl"];

/**
 * Textures waiting for the GPU, oldest first, each once: the warm-up asks again for every texture of
 * the scene each time it settles, and a queue of repeats (each taking one of the frame's few slots)
 * fell so far behind that rooms stayed hidden for a minute waiting for their textures.
 */
const pending = new Map<THREE.Texture, { promise: Promise<void>; done: () => void }>();

const uploaded = (gl: Renderer, t: THREE.Texture) => !!(gl.properties.get(t) as { __webglTexture?: unknown }).__webglTexture;

/** Queues a texture for upload; resolves once it is on the GPU. */
export function upload(gl: Renderer, tex: THREE.Texture): Promise<void> {
  if (!tex.image || uploaded(gl, tex)) return Promise.resolve();
  const queued = pending.get(tex);
  if (queued) return queued.promise;
  let done = () => {};
  const promise = new Promise<void>((r) => (done = r));
  pending.set(tex, { promise, done });
  return promise;
}

/** Uploads up to `n` queued textures: called once per frame (see Warmup). Ones already sent cost nothing. */
export function uploadSome(gl: Renderer, n: number) {
  let left = n;
  for (const [tex, p] of pending) {
    if (left <= 0) break;
    pending.delete(tex);
    if (tex.image && !uploaded(gl, tex)) {
      gl.initTexture(tex);
      left--;
    }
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

