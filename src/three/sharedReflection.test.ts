// The mirror floor's shared reflection: one per renderer and settings, drawn only when a mirror is on
// screen and the eye is on its reflecting side. The renderer is a stub that records what is drawn.
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { acquireReflection, SharedReflection, shown, type Settings } from "./sharedReflection";

const SETTINGS: Settings = {
  resolution: 64,
  blurX: 0,
  blurY: 0,
  minDepthThreshold: 0.9,
  maxDepthThreshold: 1,
  depthScale: 0,
  depthToBlurRatioBias: 0.25,
};

/** a renderer that records render targets and draws */
function stubRenderer({ autoClear = true } = {}) {
  const targets: (THREE.WebGLRenderTarget | null)[] = [];
  const gl = {
    xr: { enabled: true },
    shadowMap: { autoUpdate: true },
    autoClear,
    state: { buffers: { depth: { setMask: vi.fn() } } },
    clear: vi.fn(),
    setRenderTarget: vi.fn((t: THREE.WebGLRenderTarget | null) => void targets.push(t)),
    render: vi.fn(),
  };
  return { gl: gl as unknown as THREE.WebGLRenderer & typeof gl, targets };
}

/** a 10 m mirror floor at the origin (its +Z, the reflecting side, turned up) */
function floor() {
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(10, 10));
  mesh.rotation.x = -Math.PI / 2;
  mesh.updateMatrixWorld();
  return mesh;
}

/** a visitor's eye at (0, y, 4) looking at the floor's centre */
function eye(y: number, lookAt = new THREE.Vector3(0, 0, 0)) {
  const camera = new THREE.PerspectiveCamera(60, 1.5, 0.05, 80);
  camera.position.set(0, y, 4);
  camera.lookAt(lookAt);
  camera.updateMatrixWorld();
  camera.updateProjectionMatrix();
  return camera;
}

describe("shown", () => {
  it("is true only when the object and all its parents are visible", () => {
    const parent = new THREE.Group();
    const child = new THREE.Mesh();
    parent.add(child);
    expect(shown(child)).toBe(true);
    parent.visible = false;
    expect(shown(child)).toBe(false);
    parent.visible = true;
    child.visible = false;
    expect(shown(child)).toBe(false);
  });
});

describe("SharedReflection.update", () => {
  it("draws the reflection when a mirror is on screen, hiding the mirrors meanwhile and restoring the renderer", () => {
    const { gl, targets } = stubRenderer();
    const r = new SharedReflection(gl, SETTINGS);
    const mirror = floor();
    const other = floor();
    r.members.add(mirror).add(other);
    const scene = new THREE.Scene();
    let mirrorsVisibleWhileDrawing: boolean[] = [];
    gl.render.mockImplementation(() => void (mirrorsVisibleWhileDrawing = [mirror.visible, other.visible]));

    expect(r.update(gl, scene, eye(1.6))).toBe(true);
    expect(gl.render).toHaveBeenCalledOnce();
    expect(gl.render.mock.calls[0]![0]).toBe(scene);
    expect(gl.render.mock.calls[0]![1]).toBeInstanceOf(THREE.PerspectiveCamera);
    expect(mirrorsVisibleWhileDrawing).toEqual([false, false]); // a mirror never reflects itself
    expect([mirror.visible, other.visible]).toEqual([true, true]);
    expect(targets).toEqual([r.fbo1, null]); // drawn into the reflection, then back to the screen
    expect(gl.xr.enabled).toBe(true);
    expect(gl.shadowMap.autoUpdate).toBe(true);
    expect(gl.clear).not.toHaveBeenCalled(); // autoClear clears for us
    expect(r.renders).toBe(1);
    expect(r.base.equals(new THREE.Matrix4())).toBe(false); // the texture matrix of the virtual camera
  });

  it("reflects the eye below the mirror plane", () => {
    const { gl } = stubRenderer();
    const r = new SharedReflection(gl, SETTINGS);
    r.members.add(floor());
    r.update(gl, new THREE.Scene(), eye(1.6));
    const virtual = gl.render.mock.calls[0]![1] as THREE.PerspectiveCamera;
    expect(virtual.position.y).toBeCloseTo(-1.6);
    expect(virtual.position.z).toBeCloseTo(4);
  });

  it("clears the target itself when the renderer does not, and blurs when asked", () => {
    const { gl } = stubRenderer({ autoClear: false });
    const r = new SharedReflection(gl, { ...SETTINGS, blurX: 200, blurY: 100 });
    expect(r.hasBlur).toBe(true);
    const blur = vi.spyOn(r.blur, "render").mockImplementation(() => {});
    r.members.add(floor());
    expect(r.update(gl, new THREE.Scene(), eye(1.6))).toBe(true);
    expect(gl.clear).toHaveBeenCalledOnce();
    expect(blur).toHaveBeenCalledWith(gl, r.fbo1, r.fbo2);
  });

  it("draws nothing when no mirror is on screen, hidden, or seen from behind", () => {
    const { gl } = stubRenderer();
    const r = new SharedReflection(gl, SETTINGS);
    const scene = new THREE.Scene();
    expect(r.update(gl, scene, eye(1.6))).toBe(false); // no mirror at all

    const mirror = floor();
    r.members.add(mirror);
    const away = new THREE.PerspectiveCamera(60, 1.5, 0.05, 80);
    away.position.set(0, 1.6, 30); // 25 m past the mirror, looking further away from it
    away.lookAt(0, 1.6, 100);
    away.updateMatrixWorld();
    expect(r.update(gl, scene, away)).toBe(false);

    const room = new THREE.Group();
    room.add(mirror);
    room.visible = false;
    expect(r.update(gl, scene, eye(1.6))).toBe(false); // its room is hidden
    room.visible = true;
    room.updateMatrixWorld();

    expect(r.update(gl, scene, eye(-1))).toBe(false); // under the floor
    expect(gl.render).not.toHaveBeenCalled();
    expect(r.renders).toBe(0);
  });
});

describe("acquireReflection", () => {
  it("shares one reflection per renderer and settings, and disposes it when the last user leaves", () => {
    const { gl } = stubRenderer();
    const a = acquireReflection(gl, "floor", SETTINGS);
    const b = acquireReflection(gl, "floor", SETTINGS);
    const c = acquireReflection(gl, "wall", SETTINGS);
    expect(b.reflection).toBe(a.reflection);
    expect(c.reflection).not.toBe(a.reflection);
    expect(a.reflection.users).toBe(2);
    expect(acquireReflection(stubRenderer().gl, "floor", SETTINGS).reflection).not.toBe(a.reflection); // another canvas

    const dispose = vi.spyOn(a.reflection.fbo1, "dispose");
    a.release();
    expect(dispose).not.toHaveBeenCalled(); // still used
    b.release();
    expect(dispose).toHaveBeenCalledOnce();
    expect(acquireReflection(gl, "floor", SETTINGS).reflection).not.toBe(a.reflection); // made anew
    c.release();
  });
});
