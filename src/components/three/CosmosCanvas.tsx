// The observatory sky behind every page: nebula, stars, and the scene of the current stage
// (portal on the entrance, constellation of the five universes, the room's planet).
// Loaded lazily after the first paint; purely decorative for assistive tech (aria-hidden),
// every action it offers also exists in the HTML interface above it.
import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Sparkles, Stars } from "@react-three/drei";
import * as THREE from "three";
import { frugalRenderer } from "../../three/renderer";
import { cosmosStore } from "../../context/cosmosStore";
import { useCosmos } from "../../hooks/useCosmos";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import type { Stage } from "../../hooks/useStage";
import { getRoom } from "../../lib/rooms";
import { Constellation } from "./Constellation";
import { Planet } from "./Planet";
import { WarpField } from "./WarpField";

/* ---------------------------------------------------------------- nebula */

const nebulaVertex = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = normalize(position);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;
const nebulaFragment = /* glsl */ `
  uniform vec3 uA;
  uniform vec3 uB;
  uniform float uTime;
  uniform float uIntensity;
  varying vec3 vDir;
  // 3D simplex noise (Ashima Arts / Stefan Gustavson, MIT): organic shapes, no grid artifacts
  vec3 mod289(vec3 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 mod289(vec4 x) { return x - floor(x * (1.0 / 289.0)) * 289.0; }
  vec4 permute(vec4 x) { return mod289(((x * 34.0) + 10.0) * x); }
  vec4 taylorInvSqrt(vec4 r) { return 1.79284291400159 - 0.85373472095314 * r; }
  float snoise(vec3 v) {
    const vec2 C = vec2(1.0 / 6.0, 1.0 / 3.0);
    const vec4 D = vec4(0.0, 0.5, 1.0, 2.0);
    vec3 i = floor(v + dot(v, C.yyy));
    vec3 x0 = v - i + dot(i, C.xxx);
    vec3 g = step(x0.yzx, x0.xyz);
    vec3 l = 1.0 - g;
    vec3 i1 = min(g.xyz, l.zxy);
    vec3 i2 = max(g.xyz, l.zxy);
    vec3 x1 = x0 - i1 + C.xxx;
    vec3 x2 = x0 - i2 + C.yyy;
    vec3 x3 = x0 - D.yyy;
    i = mod289(i);
    vec4 p = permute(permute(permute(i.z + vec4(0.0, i1.z, i2.z, 1.0)) + i.y + vec4(0.0, i1.y, i2.y, 1.0)) + i.x + vec4(0.0, i1.x, i2.x, 1.0));
    float n_ = 0.142857142857;
    vec3 ns = n_ * D.wyz - D.xzx;
    vec4 j = p - 49.0 * floor(p * ns.z * ns.z);
    vec4 x_ = floor(j * ns.z);
    vec4 y_ = floor(j - 7.0 * x_);
    vec4 x = x_ * ns.x + ns.yyyy;
    vec4 y = y_ * ns.x + ns.yyyy;
    vec4 h = 1.0 - abs(x) - abs(y);
    vec4 b0 = vec4(x.xy, y.xy);
    vec4 b1 = vec4(x.zw, y.zw);
    vec4 s0 = floor(b0) * 2.0 + 1.0;
    vec4 s1 = floor(b1) * 2.0 + 1.0;
    vec4 sh = -step(h, vec4(0.0));
    vec4 a0 = b0.xzyw + s0.xzyw * sh.xxyy;
    vec4 a1 = b1.xzyw + s1.xzyw * sh.zzww;
    vec3 p0 = vec3(a0.xy, h.x);
    vec3 p1 = vec3(a0.zw, h.y);
    vec3 p2 = vec3(a1.xy, h.z);
    vec3 p3 = vec3(a1.zw, h.w);
    vec4 norm = taylorInvSqrt(vec4(dot(p0, p0), dot(p1, p1), dot(p2, p2), dot(p3, p3)));
    p0 *= norm.x; p1 *= norm.y; p2 *= norm.z; p3 *= norm.w;
    vec4 m = max(0.5 - vec4(dot(x0, x0), dot(x1, x1), dot(x2, x2), dot(x3, x3)), 0.0);
    m = m * m;
    return 105.0 * dot(m * m, vec4(dot(p0, x0), dot(p1, x1), dot(p2, x2), dot(p3, x3)));
  }
  float fbm(vec3 p) { float v = 0.0; float a = 0.5; for (int i = 0; i < 5; i++) { v += a * (snoise(p) * 0.5 + 0.5); p = p * 2.02 + 3.1; a *= 0.5; } return v; }
  void main() {
    vec3 d = normalize(vDir);
    float n = fbm(d * 2.2 + vec3(uTime * 0.008, 0.0, uTime * 0.004));
    float m = fbm(d * 3.6 - vec3(0.0, uTime * 0.01, 0.0) + 7.0);
    vec3 col = vec3(0.0157, 0.0235, 0.047);
    col += uA * smoothstep(0.3, 0.95, n) * 0.4 * uIntensity;
    col += uB * smoothstep(0.35, 1.0, m) * 0.34 * uIntensity;
    col += vec3(1.0) * pow(smoothstep(0.7, 1.0, n * m * 1.6), 3.0) * 0.08 * uIntensity;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }
`;

function Nebula({ colors, intensity, still }: { colors: [string, string]; intensity: number; still: boolean }) {
  const material = useMemo(
    () =>
      // greenskill-ok GS-3D-05: the cosmos canvas lives for the whole visit
      new THREE.ShaderMaterial({
        uniforms: {
          uA: { value: new THREE.Color(colors[0]) },
          uB: { value: new THREE.Color(colors[1]) },
          uTime: { value: 0 },
          uIntensity: { value: intensity },
        },
        vertexShader: nebulaVertex,
        fragmentShader: nebulaFragment,
        side: THREE.BackSide,
        depthWrite: false,
        toneMapped: false,
      }),
    // created once; colours and intensity glide towards their targets below
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );
  const targetA = useMemo(() => new THREE.Color(), []);
  const targetB = useMemo(() => new THREE.Color(), []);

  useFrame((_, dt) => {
    const u = material.uniforms;
    if (!u.uA || !u.uB || !u.uTime || !u.uIntensity) return;
    const k = still ? 1 : 1 - Math.exp(-dt * 2.2);
    targetA.set(colors[0]);
    targetB.set(colors[1]);
    (u.uA.value as THREE.Color).lerp(targetA, k);
    (u.uB.value as THREE.Color).lerp(targetB, k);
    u.uIntensity.value += (intensity - u.uIntensity.value) * k;
    if (!still) u.uTime.value += dt;
  });

  return (
    <mesh material={material} renderOrder={-10}>
      <sphereGeometry args={[90, 48, 32]} />
    </mesh>
  );
}

/* ---------------------------------------------------------------- camera */

/** The camera drifts slightly with the pointer: the sky has depth. */
function Parallax({ still }: { still: boolean }) {
  const { camera, pointer } = useThree();
  useFrame((_, dt) => {
    const k = 1 - Math.exp(-dt * 2);
    const tx = still ? 0 : pointer.x * 0.7;
    const ty = still ? 0 : pointer.y * 0.45;
    camera.position.x += (tx - camera.position.x) * k;
    camera.position.y += (ty - camera.position.y) * k;
    camera.lookAt(0, 0, 0);
  });
  return null;
}

/* ---------------------------------------------------------------- portal (entrance) */

const vortexFragment = /* glsl */ `
  uniform float uTime;
  uniform vec3 uA;
  uniform vec3 uB;
  varying vec2 vUv;
  void main() {
    vec2 p = vUv - 0.5;
    float r = length(p) * 2.0;
    float a = atan(p.y, p.x);
    float swirl = sin(a * 5.0 + r * 9.0 - uTime * 1.6) * 0.5 + 0.5;
    float swirl2 = sin(a * 3.0 - r * 14.0 + uTime * 1.1) * 0.5 + 0.5;
    vec3 col = mix(uA, uB, swirl) * (0.35 + 0.65 * swirl2);
    col += vec3(1.0) * smoothstep(0.35, 0.0, r) * 0.9;
    float alpha = smoothstep(1.0, 0.55, r) * (0.55 + 0.45 * swirl);
    gl_FragColor = vec4(col * alpha, alpha);
    #include <colorspace_fragment>
  }
`;

function Portal({ still }: { still: boolean }) {
  const group = useRef<THREE.Group>(null);
  const inner = useRef<THREE.Mesh>(null);
  const { viewport } = useThree();
  const wide = viewport.aspect > 1.1;
  const material = useMemo(
    () =>
      new THREE.ShaderMaterial({
        uniforms: { uTime: { value: 0 }, uA: { value: new THREE.Color("#38BDF8") }, uB: { value: new THREE.Color("#8B5CF6") } },
        vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
        fragmentShader: vortexFragment,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        toneMapped: false,
      }),
    [],
  );

  useFrame((_, dt) => {
    if (still) return;
    const t = material.uniforms.uTime;
    if (t) t.value += dt;
    if (group.current) group.current.rotation.z += dt * 0.08;
    if (inner.current) inner.current.rotation.z -= dt * 0.25;
  });

  const scale = wide ? Math.min(1.15, viewport.width / 20) : Math.min(0.8, viewport.width / 7);
  return (
    <group position={wide ? [viewport.width * 0.2, 0.2, 0] : [0, viewport.height * 0.12, -4]} scale={scale}>
      <group ref={group}>
        <mesh>
          <torusGeometry args={[2.6, 0.045, 16, 160]} />
          <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
        </mesh>
        <mesh rotation-z={0.6}>
          <torusGeometry args={[2.95, 0.018, 8, 160, Math.PI * 1.35]} />
          <meshBasicMaterial color="#fbbf24" toneMapped={false} />
        </mesh>
        <mesh rotation-z={2.8}>
          <torusGeometry args={[3.25, 0.012, 8, 160, Math.PI * 0.8]} />
          <meshBasicMaterial color="#a78bfa" toneMapped={false} />
        </mesh>
      </group>
      <mesh ref={inner} material={material}>
        <circleGeometry args={[2.6, 96]} />
      </mesh>
      <Sparkles count={70} scale={[8, 8, 3]} size={3} speed={still ? 0 : 0.4} color="#bae6fd" opacity={0.8} />
    </group>
  );
}

/* ---------------------------------------------------------------- room planet */

function RoomPlanet({ roomId }: { roomId: string }) {
  const room = getRoom(roomId);
  const { viewport } = useThree();
  if (!room) return null;
  const wide = viewport.aspect > 1.1;
  return (
    <Planet
      key={room.id}
      colors={room.nebula}
      radius={wide ? 2.6 : 1.6}
      position={wide ? [viewport.width * 0.32, viewport.height * 0.12, -5] : [viewport.width * 0.25, viewport.height * 0.32, -7]}
      spin
    />
  );
}

/* ---------------------------------------------------------------- canvas */

interface Props {
  stage: Stage;
  roomId: string | null;
  nebula: [string, string];
  covered: boolean;
}

export default function CosmosCanvas({ stage, roomId, nebula, covered }: Props) {
  const { warp } = useCosmos();
  const still = useReducedMotion();
  const [created, setCreated] = useState(false);

  // the warp may only start once the sky can draw it
  useEffect(() => {
    if (!created) return;
    cosmosStore.set({ ready: true });
    return () => cosmosStore.set({ ready: false });
  }, [created]);

  const intensity = stage === "portal" ? 1 : stage === "constellation" ? 1 : stage === "room" ? 1.25 : 0.7;
  const paused = covered && !warp;

  return (
    <div
      aria-hidden="true"
      className={`fixed inset-0 transition-opacity duration-1000 ${warp ? "z-[80]" : "z-0"} ${paused ? "invisible" : ""}`}
      style={{ opacity: created ? 1 : 0 }}
    >
      <Canvas
        camera={{ position: [0, 0, 14], fov: 50, near: 0.1, far: 200 }}
        dpr={[1, 1.5]}
        frameloop={paused ? "never" : still && !warp ? "demand" : "always"}
        // a background sky does not need the discrete GPU of a dual-GPU laptop: the browser chooses
        gl={{ antialias: true }}
        onCreated={(s) => {
          frugalRenderer(s);
          setCreated(true);
        }}
      >
        <color attach="background" args={["#04060c"]} />
        <Nebula colors={nebula} intensity={intensity} still={still} />
        <Stars radius={70} depth={40} count={3500} factor={3.2} saturation={0.2} fade speed={still ? 0 : 0.5} />
        <Sparkles count={50} scale={[26, 14, 10]} size={1.6} speed={still ? 0 : 0.25} color="#cbd5e1" opacity={0.45} />
        <Parallax still={still} />
        {/* 3D text loads its font: the sky shows meanwhile */}
        <Suspense fallback={null}>
          {stage === "portal" && <Portal still={still} />}
          {stage === "constellation" && <Constellation still={still} />}
          {stage === "room" && roomId && <RoomPlanet roomId={roomId} />}
        </Suspense>
        <WarpField />
      </Canvas>
    </div>
  );
}
