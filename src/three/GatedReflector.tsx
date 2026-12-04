// drei's MeshReflectorMaterial (MIT, @react-three/drei 10.7), drawing its mirror only when it is seen,
// and once per frame for every mirror on the same plane.
//
// drei's version draws the whole scene again on every frame for every reflector, wherever the visitor
// stands: deep in a wing, looking away from the rotunda, the rotunda's mirror floor still re-rendered
// the wing, its bays and the roulette table; on /frise each corridor segment's floor re-rendered the
// scene once more (GreenSkill GS-3D-06). Here reflectors with the same plane and settings share one
// reflection (the virtual camera only depends on the eye and the plane), and it is drawn only when
// one of them is on screen and the eye is on its mirror side. Otherwise the last image stays: nobody
// sees it.
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from "react";
import { extend, useFrame, useThree, type ThreeElement } from "@react-three/fiber";
import { MeshReflectorMaterial as MeshReflectorMaterialImpl } from "@react-three/drei/materials/MeshReflectorMaterial.js";
import * as THREE from "three";
import { acquireReflection } from "./sharedReflection";

declare module "@react-three/fiber" {
  interface ThreeElements {
    gatedReflectorMaterialImpl: ThreeElement<typeof MeshReflectorMaterialImpl>;
  }
}

export type GatedReflectorProps = Omit<ThreeElement<typeof MeshReflectorMaterialImpl>, "args"> & {
  resolution?: number;
  blur?: [number, number] | number;
  mixBlur?: number;
  mixStrength?: number;
  minDepthThreshold?: number;
  maxDepthThreshold?: number;
  depthScale?: number;
  depthToBlurRatioBias?: number;
  mirror?: number;
  mixContrast?: number;
};

export const GatedReflector = forwardRef<MeshReflectorMaterialImpl, GatedReflectorProps>(function GatedReflector(
  {
    mixBlur = 0,
    mixStrength = 1,
    resolution = 256,
    blur = [0, 0],
    minDepthThreshold = 0.9,
    maxDepthThreshold = 1,
    depthScale = 0,
    depthToBlurRatioBias = 0.25,
    mirror = 0,
    mixContrast = 1,
    ...props
  },
  ref,
) {
  extend({ GatedReflectorMaterialImpl: MeshReflectorMaterialImpl });
  const gl = useThree((s) => s.gl);
  const materialRef = useRef<MeshReflectorMaterialImpl>(null);
  useImperativeHandle(ref, () => materialRef.current as MeshReflectorMaterialImpl, []);
  const [blurX, blurY] = Array.isArray(blur) ? blur : [blur, blur];
  const hasBlur = blurX + blurY > 0;
  const textureMatrix = useMemo(() => new THREE.Matrix4(), []);
  const mesh = useRef<THREE.Mesh | null>(null);

  // the plane is found from the mesh on its first frame (all floors here lie flat on y = 0)
  const key = [resolution, blurX, blurY, minDepthThreshold, maxDepthThreshold, depthScale, depthToBlurRatioBias].join("|");
  const handle = useMemo(
    () => acquireReflection(gl, key, { resolution, blurX, blurY, minDepthThreshold, maxDepthThreshold, depthScale, depthToBlurRatioBias }),
    // eslint-disable-next-line react-hooks/exhaustive-deps -- the key carries every setting
    [gl, key],
  );
  useEffect(
    () => () => {
      if (mesh.current) handle.reflection.members.delete(mesh.current);
      handle.release();
    },
    [handle],
  );

  const reflectorProps = {
    mirror,
    textureMatrix,
    mixBlur,
    tDiffuse: handle.reflection.fbo1.texture,
    tDepth: handle.reflection.fbo1.depthTexture,
    tDiffuseBlur: handle.reflection.fbo2.texture,
    hasBlur,
    mixStrength,
    minDepthThreshold,
    maxDepthThreshold,
    depthScale,
    depthToBlurRatioBias,
    distortion: 1,
    mixContrast,
    "defines-USE_BLUR": hasBlur ? "" : undefined,
    "defines-USE_DEPTH": depthScale > 0 ? "" : undefined,
  };

  useFrame(({ gl, scene, camera }) => {
    const m = materialRef.current as (MeshReflectorMaterialImpl & { parent?: THREE.Mesh; __r3f?: { parent?: { object?: THREE.Mesh } } }) | null;
    const parent = m?.parent ?? m?.__r3f?.parent?.object ?? null;
    if (!parent) return;
    const r = handle.reflection;
    if (mesh.current !== parent) {
      if (mesh.current) r.members.delete(mesh.current);
      mesh.current = parent;
      r.members.add(parent);
      // at draw time, after every useFrame: the reflection of this frame, whoever drew it
      parent.onBeforeRender = () => void textureMatrix.copy(r.base).multiply(parent.matrixWorld);
    }
    // one member draws the shared reflection, once per frame
    if (r.members.values().next().value === parent) r.update(gl, scene, camera);
  });

  return (
    <gatedReflectorMaterialImpl
      attach="material"
      // defines cannot change on a live material: a new one when they do
      key={`key${reflectorProps["defines-USE_BLUR"]}${reflectorProps["defines-USE_DEPTH"]}`}
      ref={materialRef}
      {...reflectorProps}
      {...props}
    />
  );
});
