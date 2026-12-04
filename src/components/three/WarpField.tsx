// ChronoJump: 1 500 stars stretched into light-speed streaks, field of view 50° → 98° → 50°.
// Towards the future they rush past forwards in the room's colour; back to the archives they
// recede, amber, as if time ran in reverse. Driven by cosmosStore.warp (see useWarp).
import { useMemo, useRef } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import * as THREE from "three";
import { cosmosStore, WARP_MS } from "../../context/cosmosStore";

const COUNT = 1500;
const DEPTH = 140;

const vertex = /* glsl */ `
  attribute float aEnd;
  uniform float uWarp;
  uniform float uOffset;
  uniform float uDir;
  varying float vEnd;
  void main() {
    vec3 p = position;
    p.z = mod(p.z + uOffset, ${DEPTH.toFixed(1)}) - ${DEPTH.toFixed(1)};
    // the tail trails behind the motion: away from us going forwards, towards us going back
    p.z -= uDir * aEnd * (0.15 + uWarp * uWarp * 22.0);
    vEnd = aEnd;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);
  }
`;
const fragment = /* glsl */ `
  uniform float uWarp;
  uniform vec3 uColor;
  varying float vEnd;
  void main() {
    vec3 col = mix(vec3(1.0), uColor, 0.55 + vEnd * 0.45);
    gl_FragColor = vec4(col, uWarp * (1.0 - vEnd * 0.85));
    #include <colorspace_fragment>
  }
`;

export function WarpField() {
  const group = useRef<THREE.Group>(null);
  const { camera } = useThree();
  const baseFov = useRef<number | null>(null);

  const geometry = useMemo(() => {
    const positions = new Float32Array(COUNT * 2 * 3);
    const ends = new Float32Array(COUNT * 2);
    for (let i = 0; i < COUNT; i++) {
      const r = 1.2 + Math.random() * 11;
      const a = Math.random() * Math.PI * 2;
      const z = -Math.random() * DEPTH;
      for (let v = 0; v < 2; v++) {
        const o = (i * 2 + v) * 3;
        positions[o] = Math.cos(a) * r;
        positions[o + 1] = Math.sin(a) * r;
        positions[o + 2] = z;
        ends[i * 2 + v] = v;
      }
    }
    // greenskill-ok GS-3D-05: mounted once in the cosmos canvas
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    g.setAttribute("aEnd", new THREE.BufferAttribute(ends, 1));
    return g;
  }, []);

  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uWarp: { value: 0 }, uOffset: { value: 0 }, uDir: { value: 1 }, uColor: { value: new THREE.Color("#38bdf8") } },
        vertexShader: vertex,
        fragmentShader: fragment,
        transparent: true,
        depthWrite: false,
        depthTest: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  useFrame((_, dt) => {
    const g = group.current;
    const cam = camera as THREE.PerspectiveCamera;
    const warp = cosmosStore.get().warp;
    if (baseFov.current === null) baseFov.current = cam.fov;
    const u = material.uniforms;
    if (!g || !u.uWarp || !u.uOffset || !u.uColor || !u.uDir) return;

    if (!warp) {
      g.visible = false;
      if (cam.fov !== baseFov.current) {
        cam.fov = baseFov.current;
        cam.updateProjectionMatrix();
      }
      return;
    }
    const p = Math.min(1, (performance.now() - warp.startedAt) / WARP_MS);
    // ease in fast, hold the peak, settle: sin-shaped intensity
    const w = Math.sin(Math.PI * p);
    g.visible = true;
    g.position.copy(cam.position);
    g.quaternion.copy(cam.quaternion);
    const dir = warp.direction === "past" ? -1 : 1;
    u.uWarp.value = w;
    u.uDir.value = dir;
    u.uOffset.value += dir * dt * (8 + 260 * w * w);
    (u.uColor.value as THREE.Color).set(warp.color);
    cam.fov = baseFov.current + 48 * w;
    cam.updateProjectionMatrix();
  });

  return (
    <group ref={group} visible={false}>
      <lineSegments geometry={geometry} material={material} frustumCulled={false} renderOrder={100} />
    </group>
  );
}
