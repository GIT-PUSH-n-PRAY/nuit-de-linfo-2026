// /frise: a space-time tunnel from 2006 to 2046. The camera flies along a CatmullRom spline,
// through a glowing arch every decade, past one monolith per exhibit.
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Line, Sparkles, Stars, Text } from "@react-three/drei";
import * as THREE from "three";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { getRoom } from "../../lib/rooms";
import { FIRST_YEAR, LAST_YEAR, PRESENT, type TimelineStop } from "../../lib/timeline";
import { createMemoryMaterial, DISPLAY_FONT, setMemoryMap, useImageTexture } from "../../three/memoryMaterial";

const START = FIRST_YEAR - 4;
const END = LAST_YEAR + 3;
const tOf = (year: number) => THREE.MathUtils.clamp((year - START) / (END - START), 0, 1);

function makeCurve() {
  const pts: THREE.Vector3[] = [];
  for (let k = 0; k <= 10; k++) {
    pts.push(new THREE.Vector3(Math.sin(k * 0.85) * 5.5, Math.cos(k * 0.6) * 1.4, -k * 15));
  }
  return new THREE.CatmullRomCurve3(pts, false, "catmullrom", 0.5);
}

const UP = new THREE.Vector3(0, 1, 0);

/** Position and orientation of something standing beside the path at a given year. */
function frameAt(curve: THREE.CatmullRomCurve3, year: number) {
  const t = tOf(year);
  const point = curve.getPointAt(t);
  const tangent = curve.getTangentAt(t).normalize();
  const side = new THREE.Vector3().crossVectors(tangent, UP).normalize();
  return { point, tangent, side };
}

/* ---------------------------------------------------------------- monolith */

interface MonolithProps {
  stop: TimelineStop;
  curve: THREE.CatmullRomCurve3;
  faded: boolean;
  active: boolean;
  onHover: (id: string | null) => void;
  onOpen: (id: string) => void;
}

function Monolith({ stop, curve, faded, active, onHover, onOpen }: MonolithProps) {
  const { exhibit } = stop;
  const texture = useImageTexture(exhibit.image);
  const room = getRoom(exhibit.room);
  const color = room?.nebula[0] ?? "#38bdf8";
  const { material, uniforms } = useMemo(() => createMemoryMaterial({ tint: color, displace: 0.12, shade: 0.5 }), [color]);
  const glow = useRef<THREE.MeshBasicMaterial>(null);
  const body = useRef<THREE.Group>(null);
  const reduced = useReducedMotion();

  useEffect(() => setMemoryMap(uniforms, texture), [texture, uniforms]);
  useEffect(() => () => material.dispose(), [material]);

  const { position, quaternion } = useMemo(() => {
    const { point, tangent, side } = frameAt(curve, stop.at);
    const position = point.clone().addScaledVector(side, stop.side * 3.8).add(new THREE.Vector3(0, 0.9, 0));
    // face the traveller coming from the past, turned a little towards the path
    const facing = tangent.clone().negate().addScaledVector(side, -stop.side * 0.55).normalize();
    const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), facing);
    return { position, quaternion };
  }, [curve, stop]);

  useFrame((state, dt) => {
    const goal = faded ? 1 : 0;
    uniforms.uFaded.value += (goal - uniforms.uFaded.value) * (reduced ? 1 : 1 - Math.exp(-dt * 2));
    if (!reduced) uniforms.uTime.value = state.clock.elapsedTime;
    if (glow.current) glow.current.opacity += ((active ? 0.95 : 0.35) - glow.current.opacity) * (1 - Math.exp(-dt * 8));
    // dissolve into the tunnel as the traveller passes it, instead of looming over the interface
    if (body.current) {
      const d = state.camera.position.distanceTo(position);
      body.current.scale.setScalar(Math.max(0.001, THREE.MathUtils.smoothstep(d, 4, 10)));
    }
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(exhibit.id);
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    onHover(null);
    document.body.style.cursor = "";
  };

  return (
    <group ref={body} position={position} quaternion={quaternion}>
      {/* glowing frame */}
      <mesh position={[0, 0, -0.12]}>
        <planeGeometry args={[3.25, 1.95]} />
        <meshBasicMaterial ref={glow} color={color} transparent opacity={0.35} toneMapped={false} />
      </mesh>
      <mesh material={material} onPointerOver={over} onPointerOut={out} onClick={(e) => (e.stopPropagation(), onOpen(exhibit.id))}>
        <planeGeometry args={[3.1, 1.73, 64, 36]} />
      </mesh>
      {/* the monolith's body under the image */}
      <mesh position={[0, -2.15, -0.3]}>
        <boxGeometry args={[0.5, 1.5, 0.3]} />
        <meshStandardMaterial color="#0b1222" metalness={0.6} roughness={0.35} emissive={color} emissiveIntensity={0.08} />
      </mesh>
      <Text font={DISPLAY_FONT} fontSize={0.42} position={[0, 1.35, 0]} anchorY="bottom" color={color}>
        {String(exhibit.year)}
      </Text>
      <Text font={DISPLAY_FONT} fontSize={0.19} maxWidth={3} textAlign="center" position={[0, -1.08, 0.02]} anchorY="top" color="#e8eef8">
        {exhibit.title}
      </Text>
    </group>
  );
}

/* ---------------------------------------------------------------- arches & path */

function DecadeArch({ curve, year }: { curve: THREE.CatmullRomCurve3; year: number }) {
  const { point, tangent } = frameAt(curve, year);
  const quaternion = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), tangent);
  const present = year === PRESENT;
  const color = present ? "#fbbf24" : year < PRESENT ? "#38bdf8" : "#a78bfa";
  return (
    <group position={point} quaternion={quaternion}>
      <mesh>
        <torusGeometry args={[4.6, present ? 0.09 : 0.045, 12, 128]} />
        <meshBasicMaterial color={color} toneMapped={false} />
      </mesh>
      <mesh>
        <torusGeometry args={[4.95, 0.012, 6, 128]} />
        <meshBasicMaterial color={color} transparent opacity={0.4} toneMapped={false} />
      </mesh>
      <Text font={DISPLAY_FONT} fontSize={present ? 0.9 : 0.75} position={[0, 5.3, 0]} rotation={[0, Math.PI, 0]} color={color} anchorY="bottom">
        {present ? "2026 — PRÉSENT" : String(year)}
      </Text>
    </group>
  );
}

function Path({ curve }: { curve: THREE.CatmullRomCurve3 }) {
  const { points, colors } = useMemo(() => {
    const points = curve.getSpacedPoints(240);
    const past = new THREE.Color("#38bdf8");
    const now = new THREE.Color("#fbbf24");
    const future = new THREE.Color("#a78bfa");
    const colors = points.map((_, i) => {
      const year = START + (i / 240) * (END - START);
      const k = Math.min(1, Math.abs(year - PRESENT) / 4);
      return (year < PRESENT ? past : future).clone().lerp(now, 1 - k);
    });
    return { points, colors };
  }, [curve]);

  const dust = useMemo(() => {
    const n = 2600;
    const pos = new Float32Array(n * 3);
    const p = new THREE.Vector3();
    for (let i = 0; i < n; i++) {
      curve.getPointAt(Math.random(), p);
      const a = Math.random() * Math.PI * 2;
      const r = 5 + Math.random() * 14;
      pos.set([p.x + Math.cos(a) * r, p.y + Math.sin(a) * r * 0.7, p.z + (Math.random() - 0.5) * 6], i * 3);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(pos, 3));
    return g;
  }, [curve]);

  return (
    <>
      <Line points={points.map((p) => p.clone().add(new THREE.Vector3(0, -0.6, 0)))} vertexColors={colors} lineWidth={2} transparent opacity={0.8} />
      <points geometry={dust}>
        <pointsMaterial size={0.06} color="#a5b4fc" transparent opacity={0.7} sizeAttenuation depthWrite={false} />
      </points>
    </>
  );
}

/* ---------------------------------------------------------------- camera */

function Rig({ curve, target, onYear }: { curve: THREE.CatmullRomCurve3; target: React.RefObject<number>; onYear: (y: number) => void }) {
  const { camera, pointer } = useThree();
  const current = useRef(target.current);
  const last = useRef(Math.round(target.current));
  const reduced = useReducedMotion();
  const eye = useMemo(() => new THREE.Vector3(), []);
  const look = useMemo(() => new THREE.Vector3(), []);

  useFrame((_, dt) => {
    const goal = target.current;
    current.current = reduced ? goal : current.current + (goal - current.current) * (1 - Math.exp(-dt * 2.6));
    const y = current.current;
    curve.getPointAt(tOf(y - 4.2), eye);
    curve.getPointAt(tOf(y + 2.6), look);
    eye.y += 1.4;
    look.y += 0.7;
    if (!reduced) {
      eye.x += pointer.x * 0.6;
      eye.y += pointer.y * 0.35;
    }
    camera.position.copy(eye);
    camera.lookAt(look);
    const rounded = Math.round(y);
    if (rounded !== last.current) {
      last.current = rounded;
      onYear(rounded);
    }
  });
  return null;
}

/* ---------------------------------------------------------------- canvas */

export interface Timeline3DProps {
  stops: TimelineStop[];
  target: React.RefObject<number>;
  activeId: string | null;
  isVisited: (id: string) => boolean;
  onYear: (year: number) => void;
  onHover: (id: string | null) => void;
  onOpen: (id: string) => void;
}

export default function Timeline3D({ stops, target, activeId, isVisited, onYear, onHover, onOpen }: Timeline3DProps) {
  const curve = useMemo(() => makeCurve(), []);
  const reduced = useReducedMotion();
  return (
    <Canvas camera={{ fov: 58, near: 0.1, far: 140 }} dpr={[1, 1.5]} gl={{ antialias: true }} aria-hidden="true">
      <color attach="background" args={["#04060c"]} />
      <fog attach="fog" args={["#04060c", 14, 70]} />
      <ambientLight intensity={0.5} />
      <directionalLight position={[4, 8, 6]} intensity={1.2} />
      <Stars radius={90} depth={40} count={3000} factor={3} fade speed={reduced ? 0 : 0.4} />
      <Sparkles count={120} scale={[30, 12, 160]} position={[0, 0, -75]} size={2} speed={reduced ? 0 : 0.2} color="#bae6fd" opacity={0.5} />
      <Path curve={curve} />
      {[2006, 2016, 2026, 2036, 2046].map((y) => (
        <DecadeArch key={y} curve={curve} year={y} />
      ))}
      {stops.map((s) => (
        <Monolith
          key={s.exhibit.id}
          stop={s}
          curve={curve}
          faded={!isVisited(s.exhibit.id)}
          active={s.exhibit.id === activeId}
          onHover={onHover}
          onOpen={onOpen}
        />
      ))}
      <Rig curve={curve} target={target} onYear={onYear} />
    </Canvas>
  );
}
