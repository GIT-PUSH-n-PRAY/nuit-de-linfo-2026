// /hall-3d: the museum as a circular observatory open to space. Five luminous arches (one per
// universe), a hologram on a pedestal for each exhibit, light beams from above, a reflective
// obsidian floor. A Blender hall (/models/hall.glb) replaces the code-built architecture when present.
import { Suspense, useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, Lightformer, MeshReflectorMaterial, OrbitControls, Sparkles, Stars, Text, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import type { OrbitControls as OrbitControlsImpl } from "three-stdlib";
import { rooms } from "../../lib/rooms";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { createMemoryMaterial, DISPLAY_FONT, setMemoryMap, useImageTexture } from "../../three/memoryMaterial";
import { getHaloTexture } from "../../three/halo";
import { cameraFor, hallExhibits, IMG_Y, MODEL_URL, OVERVIEW, R, roomAngle, type Slot } from "../../three/hallLayout";

/* ---------------------------------------------------------------- exhibit hologram */

interface HologramProps {
  slot: Slot;
  focused: boolean;
  faded: boolean;
  pedestal: boolean;
  onOpen: (id: string) => void;
  onHover: (id: string | null) => void;
}

function Hologram({ slot, focused, faded, pedestal, onOpen, onHover }: HologramProps) {
  const texture = useImageTexture(slot.exhibit.image);
  const room = rooms.find((r) => r.id === slot.exhibit.room);
  const color = room?.nebula[0] ?? "#38bdf8";
  const { material, uniforms } = useMemo(() => createMemoryMaterial({ tint: color, displace: 0.1, shade: 0.4 }), [color]);
  const float = useRef<THREE.Group>(null);
  const beam = useRef<THREE.MeshBasicMaterial>(null);
  const reduced = useReducedMotion();
  const quaternion = useMemo(() => new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), slot.facing), [slot.facing]);
  const phase = useMemo(() => Math.random() * Math.PI * 2, []);

  useEffect(() => setMemoryMap(uniforms, texture), [texture, uniforms]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, dt) => {
    const t = state.clock.elapsedTime;
    uniforms.uFaded.value += ((faded ? 1 : 0) - uniforms.uFaded.value) * (reduced ? 1 : 1 - Math.exp(-dt * 2));
    if (!reduced) {
      uniforms.uTime.value = t;
      if (float.current) float.current.position.y = Math.sin(t * 0.8 + phase) * 0.06;
    }
    if (beam.current) beam.current.opacity += ((focused ? 0.34 : 0.12) - beam.current.opacity) * (1 - Math.exp(-dt * 6));
  });

  const over = (e: ThreeEvent<PointerEvent>) => {
    e.stopPropagation();
    onHover(slot.exhibit.id);
    document.body.style.cursor = "pointer";
  };
  const out = () => {
    onHover(null);
    document.body.style.cursor = "";
  };

  return (
    <group position={[slot.position.x, 0, slot.position.z]} quaternion={quaternion}>
      {pedestal && (
        <>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.55, 0.7, 0.9, 48]} />
            <meshStandardMaterial color="#0a0f1c" metalness={0.85} roughness={0.25} />
          </mesh>
          <mesh position={[0, 0.91, 0]} rotation-x={-Math.PI / 2}>
            <ringGeometry args={[0.42, 0.55, 64]} />
            <meshBasicMaterial color={color} toneMapped={false} />
          </mesh>
          {/* projector beam from the pedestal up to the hologram */}
          <mesh position={[0, 1.22, 0]}>
            <cylinderGeometry args={[0.8, 0.42, 0.62, 32, 1, true]} />
            <meshBasicMaterial ref={beam} color={color} transparent opacity={0.12} side={THREE.DoubleSide} depthWrite={false} blending={THREE.AdditiveBlending} toneMapped={false} />
          </mesh>
        </>
      )}
      <group ref={float} position={[0, 0, 0]}>
        <group position={[0, IMG_Y, 0]}>
          <mesh position={[0, 0, -0.12]}>
            <planeGeometry args={[2.2, 1.3]} />
            <meshBasicMaterial color={focused ? "#ffffff" : color} transparent opacity={focused ? 0.9 : 0.45} toneMapped={false} />
          </mesh>
          <mesh material={material} onClick={(e) => (e.stopPropagation(), onOpen(slot.exhibit.id))} onPointerOver={over} onPointerOut={out}>
            <planeGeometry args={[2.1, 1.18, 48, 27]} />
          </mesh>
          <Text font={DISPLAY_FONT} fontSize={0.2} position={[0, -0.82, 0]} anchorY="top" color="#e8eef8" maxWidth={2.2} textAlign="center">
            {`${slot.exhibit.year} · ${slot.exhibit.title}`}
          </Text>
        </group>
      </group>
    </group>
  );
}

/* ---------------------------------------------------------------- architecture */

function Arch({ index }: { index: number }) {
  const room = rooms[index];
  if (!room) return null;
  const a = roomAngle(index);
  const position: [number, number, number] = [Math.sin(a) * (R + 2.2), 0, Math.cos(a) * (R + 2.2)];
  return (
    <group position={position} rotation-y={a}>
      <mesh>
        <torusGeometry args={[4.4, 0.07, 16, 96, Math.PI]} />
        <meshBasicMaterial color={room.nebula[0]} toneMapped={false} />
      </mesh>
      <mesh>
        <torusGeometry args={[4.75, 0.018, 8, 96, Math.PI]} />
        <meshBasicMaterial color={room.nebula[1]} transparent opacity={0.6} toneMapped={false} />
      </mesh>
      <Text font={DISPLAY_FONT} fontSize={0.42} position={[0, 5.05, 0]} rotation-y={Math.PI} color={room.nebula[0]} anchorY="bottom">
        {room.name}
      </Text>
    </group>
  );
}

function Atrium({ still }: { still: boolean }) {
  const ring = useRef<THREE.Group>(null);
  useFrame((_, dt) => {
    if (ring.current && !still) ring.current.rotation.y += dt * 0.15;
  });
  return (
    <group position={[0, 0, 0]}>
      <mesh position={[0, 0.12, 0]}>
        <cylinderGeometry args={[2.6, 2.8, 0.24, 64]} />
        <meshStandardMaterial color="#0b1222" metalness={0.9} roughness={0.2} />
      </mesh>
      <mesh position={[0, 0.25, 0]} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[2.3, 2.45, 96]} />
        <meshBasicMaterial color="#fbbf24" toneMapped={false} />
      </mesh>
      <group ref={ring} position={[0, 1.35, 0]} scale={0.8}>
        <mesh rotation-x={Math.PI / 2.4}>
          <torusGeometry args={[1.3, 0.035, 12, 96]} />
          <meshBasicMaterial color="#fbbf24" toneMapped={false} />
        </mesh>
        <mesh rotation-x={-Math.PI / 3} rotation-y={0.8}>
          <torusGeometry args={[1.05, 0.02, 12, 96]} />
          <meshBasicMaterial color="#7dd3fc" toneMapped={false} />
        </mesh>
        <mesh>
          <sphereGeometry args={[0.32, 32, 16]} />
          <meshBasicMaterial color="#fde68a" toneMapped={false} />
        </mesh>
        <sprite scale={3.2}>
          <spriteMaterial map={getHaloTexture()} color="#fbbf24" transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
        </sprite>
      </group>
      <Sparkles count={60} scale={[4, 3, 4]} position={[0, 1.6, 0]} size={3} speed={still ? 0 : 0.35} color="#fde68a" />
    </group>
  );
}

function Floor() {
  return (
    <mesh rotation-x={-Math.PI / 2}>
      <circleGeometry args={[30, 96]} />
      <MeshReflectorMaterial
        resolution={512}
        blur={[300, 80]}
        mixBlur={1}
        mixStrength={30}
        roughness={0.6}
        depthScale={1}
        minDepthThreshold={0.4}
        maxDepthThreshold={1.4}
        color="#0a0f1c"
        metalness={0.7}
        mirror={0.75}
      />
    </mesh>
  );
}

/** Loads the Blender hall and returns its exhibit slots (objects named like "climat-1"). */
function GlbHall({ onSlots }: { onSlots: (slots: Slot[]) => void }) {
  const { scene } = useGLTF(MODEL_URL);
  useEffect(() => {
    scene.updateMatrixWorld(true);
    const slots: Slot[] = [];
    for (const exhibit of hallExhibits) {
      if (!exhibit.hallSlot) continue;
      const obj = scene.getObjectByName(exhibit.hallSlot);
      if (!obj) continue;
      obj.visible = false; // our own hologram is drawn in its place
      const position = obj.getWorldPosition(new THREE.Vector3());
      const facing = new THREE.Vector3().sub(position).setY(0).normalize();
      slots.push({ exhibit, position, facing });
    }
    onSlots(slots);
  }, [scene, onSlots]);
  return <primitive object={scene} />;
}

/* ---------------------------------------------------------------- camera */

function CameraRig({ slot, controls, instant }: { slot: Slot | null; controls: React.RefObject<OrbitControlsImpl | null>; instant: boolean }) {
  const { camera } = useThree();
  const goal = useRef(OVERVIEW);
  const moving = useRef(true);

  useEffect(() => {
    goal.current = slot ? cameraFor(slot) : OVERVIEW;
    moving.current = true;
  }, [slot]);

  useFrame((_, dt) => {
    const c = controls.current;
    if (!moving.current || !c) return;
    const k = instant ? 1 : 1 - Math.exp(-dt * 3);
    camera.position.lerp(goal.current.position, k);
    c.target.lerp(goal.current.target, k);
    c.update();
    if (camera.position.distanceTo(goal.current.position) < 0.01) moving.current = false;
  });

  useEffect(() => {
    const c = controls.current;
    if (!c) return;
    const stop = () => {
      moving.current = false;
    };
    c.addEventListener("start", stop);
    return () => c.removeEventListener("start", stop);
  }, [controls]);

  return null;
}

/* ---------------------------------------------------------------- canvas */

export interface HallSceneProps {
  mode: "glb" | "procedural";
  slots: Slot[];
  focusedId: string | null;
  hoveredId: string | null;
  isVisited: (id: string) => boolean;
  onGlbSlots: (slots: Slot[]) => void;
  onOpen: (id: string) => void;
  onHover: (id: string | null) => void;
}

export default function HallScene3D({ mode, slots, focusedId, hoveredId, isVisited, onGlbSlots, onOpen, onHover }: HallSceneProps) {
  const still = useReducedMotion();
  const controls = useRef<OrbitControlsImpl | null>(null);
  const focusedSlot = slots.find((s) => s.exhibit.id === focusedId) ?? null;

  return (
    <Canvas camera={{ position: OVERVIEW.position.toArray(), fov: 55, near: 0.1, far: 200 }} dpr={[1, 1.5]} gl={{ antialias: true }} aria-hidden="true">
      <color attach="background" args={["#04060c"]} />
      <fog attach="fog" args={["#04060c", 20, 60]} />
      <ambientLight intensity={0.25} />
      <pointLight position={[0, 6, 0]} intensity={40} color="#fde68a" distance={22} />
      {/* image-based lighting built from light panels: no HDR file to download */}
      <Environment resolution={128}>
        <Lightformer form="ring" intensity={2} color="#7dd3fc" position={[0, 8, 0]} rotation-x={Math.PI / 2} scale={10} />
        <Lightformer form="rect" intensity={1.2} color="#a78bfa" position={[-10, 3, -6]} scale={[10, 3, 1]} />
        <Lightformer form="rect" intensity={1.2} color="#fbbf24" position={[10, 3, 6]} scale={[10, 3, 1]} />
      </Environment>
      <Stars radius={80} depth={30} count={3500} factor={3.5} fade speed={still ? 0 : 0.4} />
      <Sparkles count={140} scale={[30, 10, 30]} position={[0, 4, 0]} size={1.8} speed={still ? 0 : 0.2} color="#bae6fd" opacity={0.5} />

      <Suspense fallback={null}>
        {mode === "glb" ? (
          <GlbHall onSlots={onGlbSlots} />
        ) : (
          <>
            <Floor />
            {rooms.map((_, i) => (
              <Arch key={i} index={i} />
            ))}
            <Atrium still={still} />
          </>
        )}
      </Suspense>

      {slots.map((s) => (
        <Hologram
          key={s.exhibit.id}
          slot={s}
          pedestal={mode === "procedural"}
          focused={s.exhibit.id === focusedId || s.exhibit.id === hoveredId}
          faded={!isVisited(s.exhibit.id)}
          onOpen={onOpen}
          onHover={onHover}
        />
      ))}

      <OrbitControls
        ref={controls}
        makeDefault
        enablePan={false}
        minDistance={2}
        maxDistance={24}
        maxPolarAngle={Math.PI / 2 - 0.06}
        autoRotate={!still && !focusedId}
        autoRotateSpeed={0.25}
      />
      <CameraRig slot={focusedSlot} controls={controls} instant={still} />
    </Canvas>
  );
}
