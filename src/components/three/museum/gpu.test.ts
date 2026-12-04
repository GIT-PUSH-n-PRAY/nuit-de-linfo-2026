import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { texturesOf, upload, uploadSome } from "./gpu";

/** A renderer that only knows which textures are on the GPU. */
function fakeRenderer() {
  const onGpu = new Set<THREE.Texture>();
  const gl = {
    properties: { get: (t: THREE.Texture) => (onGpu.has(t) ? { __webglTexture: {} } : {}) },
    initTexture: vi.fn((t: THREE.Texture) => onGpu.add(t)),
  };
  return { gl: gl as unknown as Parameters<typeof upload>[0], onGpu, initTexture: gl.initTexture };
}

const texture = () => new THREE.Texture({ width: 1, height: 1 } as unknown as HTMLImageElement);

describe("GPU upload queue", () => {
  it("uploads queued textures a few per frame, in order, and resolves each once it is on the GPU", async () => {
    const { gl, initTexture } = fakeRenderer();
    const [a, b, c] = [texture(), texture(), texture()];
    const done = vi.fn();
    void upload(gl, a).then(() => done("a"));
    void upload(gl, b).then(() => done("b"));
    void upload(gl, c).then(() => done("c"));

    uploadSome(gl, 2);
    await Promise.resolve();
    expect(initTexture.mock.calls.map(([t]) => t)).toEqual([a, b]);
    expect(done.mock.calls.flat()).toEqual(["a", "b"]);

    uploadSome(gl, 2);
    await Promise.resolve();
    expect(done.mock.calls.flat()).toEqual(["a", "b", "c"]);
    uploadSome(gl, 2); // nothing left: no error
    expect(initTexture).toHaveBeenCalledTimes(3);
  });

  it("resolves at once for a texture already on the GPU or without an image", async () => {
    const { gl, onGpu, initTexture } = fakeRenderer();
    const already = texture();
    onGpu.add(already);
    await upload(gl, already);
    await upload(gl, new THREE.Texture());
    uploadSome(gl, 5);
    expect(initTexture).not.toHaveBeenCalled();
  });

  it("does not upload twice a texture another queue entry already sent", async () => {
    const { gl, initTexture } = fakeRenderer();
    const shared = texture();
    const first = upload(gl, shared);
    const second = upload(gl, shared);
    uploadSome(gl, 2);
    await Promise.all([first, second]);
    expect(initTexture).toHaveBeenCalledTimes(1);
  });
});

describe("GPU upload queue, asked again and again", () => {
  it("queues a texture once however often it is asked for, and spends no slot on one already sent", async () => {
    const { gl, onGpu, initTexture } = fakeRenderer();
    const [a, b, c] = [texture(), texture(), texture()];
    // the warm-up asks for the same textures every time the scene settles
    const asks = [a, b, a, b, a, c].map((t) => upload(gl, t));
    onGpu.add(b); // sent meanwhile by three itself (drawn once)
    uploadSome(gl, 2);
    await Promise.all(asks);
    expect(initTexture.mock.calls.map(([t]) => t)).toEqual([a, c]);
  });
});

describe("texturesOf", () => {
  it("collects every texture of every material under an object, once", () => {
    const map = texture();
    const normal = texture();
    const painted = new THREE.MeshStandardMaterial({ map, normalMap: normal });
    const twoSided = new THREE.Mesh(new THREE.BufferGeometry(), [painted, new THREE.MeshBasicMaterial({ map })]);
    const root = new THREE.Group().add(twoSided, new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial()));
    root.add(new THREE.Group());

    expect(texturesOf(root)).toEqual(new Set([map, normal]));
  });
});
