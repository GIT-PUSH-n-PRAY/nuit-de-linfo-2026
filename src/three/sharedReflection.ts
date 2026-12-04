// The reflection drawn for GatedReflector (see GatedReflector.tsx): one per plane and settings,
// shared by every mirror on that plane, drawn only when one of them is on screen.
import { BlurPass } from "@react-three/drei/materials/BlurPass.js";
import * as THREE from "three";

export interface Settings {
  resolution: number;
  blurX: number;
  blurY: number;
  minDepthThreshold: number;
  maxDepthThreshold: number;
  depthScale: number;
  depthToBlurRatioBias: number;
}

/** True when the object and all its parents are visible. */
export function shown(o: THREE.Object3D) {
  for (let p: THREE.Object3D | null = o; p; p = p.parent) if (!p.visible) return false;
  return true;
}

/** One reflection, shared by every reflector on the same plane with the same settings. */
export class SharedReflection {
  readonly fbo1: THREE.WebGLRenderTarget;
  readonly fbo2: THREE.WebGLRenderTarget;
  readonly blur: BlurPass;
  readonly hasBlur: boolean;
  /** projection × view of the virtual camera, with the [0, 1] bias: × a mesh's matrixWorld = its textureMatrix */
  readonly base = new THREE.Matrix4();
  readonly members = new Set<THREE.Mesh>();
  users = 0;
  /** reflections drawn (tests, ?probe) */
  renders = 0;
  private readonly virtual = new THREE.PerspectiveCamera();
  private readonly hidden: THREE.Mesh[] = [];
  private readonly t = {
    plane: new THREE.Plane(),
    normal: new THREE.Vector3(),
    at: new THREE.Vector3(),
    eye: new THREE.Vector3(),
    rotation: new THREE.Matrix4(),
    lookAt: new THREE.Vector3(),
    clip: new THREE.Vector4(),
    view: new THREE.Vector3(),
    target: new THREE.Vector3(),
    q: new THREE.Vector4(),
    frustum: new THREE.Frustum(),
    m: new THREE.Matrix4(),
  };

  constructor(gl: THREE.WebGLRenderer, s: Settings) {
    const parameters = { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, type: THREE.HalfFloatType };
    this.fbo1 = new THREE.WebGLRenderTarget(s.resolution, s.resolution, parameters);
    this.fbo1.depthBuffer = true;
    this.fbo1.depthTexture = new THREE.DepthTexture(s.resolution, s.resolution);
    this.fbo1.depthTexture.format = THREE.DepthFormat;
    this.fbo1.depthTexture.type = THREE.UnsignedShortType;
    this.fbo2 = new THREE.WebGLRenderTarget(s.resolution, s.resolution, parameters);
    this.hasBlur = s.blurX + s.blurY > 0;
    this.blur = new BlurPass({
      gl,
      resolution: s.resolution,
      width: s.blurX,
      height: s.blurY,
      minDepthThreshold: s.minDepthThreshold,
      maxDepthThreshold: s.maxDepthThreshold,
      depthScale: s.depthScale,
      depthToBlurRatioBias: s.depthToBlurRatioBias,
    });
  }

  /**
   * Draws the reflection if a member is on screen and the eye is on the mirror side; called once per
   * frame by the first member. Returns whether it drew.
   */
  update(gl: THREE.WebGLRenderer, scene: THREE.Scene, camera: THREE.Camera) {
    const t = this.t;
    t.frustum.setFromProjectionMatrix(t.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    let first: THREE.Mesh | null = null;
    for (const mesh of this.members)
      if (shown(mesh) && t.frustum.intersectsObject(mesh)) {
        first = mesh;
        break;
      }
    if (!first) return false;

    t.at.setFromMatrixPosition(first.matrixWorld);
    t.eye.setFromMatrixPosition(camera.matrixWorld);
    t.rotation.extractRotation(first.matrixWorld);
    t.normal.set(0, 0, 1).applyMatrix4(t.rotation);
    t.view.subVectors(t.at, t.eye);
    if (t.view.dot(t.normal) > 0) return false; // behind the mirror
    t.view.reflect(t.normal).negate().add(t.at);
    t.rotation.extractRotation(camera.matrixWorld);
    t.lookAt.set(0, 0, -1).applyMatrix4(t.rotation).add(t.eye);
    t.target.subVectors(t.at, t.lookAt).reflect(t.normal).negate().add(t.at);
    const v = this.virtual;
    v.position.copy(t.view);
    v.up.set(0, 1, 0).applyMatrix4(t.rotation).reflect(t.normal);
    v.lookAt(t.target);
    v.far = (camera as THREE.PerspectiveCamera).far;
    v.updateMatrixWorld();
    v.projectionMatrix.copy(camera.projectionMatrix);
    this.base.set(0.5, 0, 0, 0.5, 0, 0.5, 0, 0.5, 0, 0, 0.5, 0.5, 0, 0, 0, 1);
    this.base.multiply(v.projectionMatrix).multiply(v.matrixWorldInverse);
    // oblique near plane on the mirror (Lengyel), so nothing under the floor is reflected
    t.plane.setFromNormalAndCoplanarPoint(t.normal, t.at).applyMatrix4(v.matrixWorldInverse);
    t.clip.set(t.plane.normal.x, t.plane.normal.y, t.plane.normal.z, t.plane.constant);
    const e = v.projectionMatrix.elements;
    t.q.set((Math.sign(t.clip.x) + e[8]) / e[0], (Math.sign(t.clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
    t.clip.multiplyScalar(2 / t.clip.dot(t.q));
    e[2] = t.clip.x;
    e[6] = t.clip.y;
    e[10] = t.clip.z + 1;
    e[14] = t.clip.w;

    const hidden = this.hidden;
    hidden.length = 0;
    for (const mesh of this.members)
      if (mesh.visible) {
        mesh.visible = false;
        hidden.push(mesh);
      }
    const xr = gl.xr.enabled;
    const shadows = gl.shadowMap.autoUpdate;
    gl.xr.enabled = false;
    gl.shadowMap.autoUpdate = false;
    gl.setRenderTarget(this.fbo1);
    gl.state.buffers.depth.setMask(true);
    if (!gl.autoClear) gl.clear();
    gl.render(scene, v);
    if (this.hasBlur) this.blur.render(gl, this.fbo1, this.fbo2);
    gl.xr.enabled = xr;
    gl.shadowMap.autoUpdate = shadows;
    gl.setRenderTarget(null);
    for (const mesh of hidden) mesh.visible = true;
    this.renders++;
    return true;
  }

  dispose() {
    this.fbo1.depthTexture?.dispose();
    this.fbo1.dispose();
    this.fbo2.dispose();
    const b = this.blur as unknown as { renderTargetA?: THREE.WebGLRenderTarget; renderTargetB?: THREE.WebGLRenderTarget };
    b.renderTargetA?.dispose();
    b.renderTargetB?.dispose();
  }
}

const shared = new WeakMap<THREE.WebGLRenderer, Map<string, SharedReflection>>();

/** The reflection for these settings, created on first use, disposed when its last user goes. */
export function acquireReflection(gl: THREE.WebGLRenderer, key: string, s: Settings) {
  let byKey = shared.get(gl);
  if (!byKey) shared.set(gl, (byKey = new Map()));
  let r = byKey.get(key);
  if (!r) byKey.set(key, (r = new SharedReflection(gl, s)));
  r.users++;
  const own = r;
  return {
    reflection: own,
    release: () => {
      if (--own.users > 0) return;
      own.dispose();
      byKey.delete(key);
    },
  };
}

