// "Relief 3D": the exhibit image projected on a 160×90 grid and pushed out by its own luminance,
// lit from the side, turnable with the pointer or the arrow keys within gentle limits.
import { useEffect, useMemo, useRef } from "react";
import { Canvas, useFrame } from "@react-three/fiber";
import { Sparkles } from "@react-three/drei";
import * as THREE from "three";
import type { Exhibit } from "../../lib/types";
import { useReducedMotion } from "../../hooks/useReducedMotion";
import { createMemoryMaterial, setMemoryMap, useImageTexture } from "../../three/memoryMaterial";

const W = 3.2;
const H = W * (768 / 1376);
const LIMIT = { x: 0.38, y: 0.62 };

interface Rotation {
  target: THREE.Vector2;
  touched: boolean;
}

function Relief({ exhibit, restoring, rot, onReady }: { exhibit: Exhibit; restoring: boolean; rot: Rotation; onReady: () => void }) {
  const mesh = useRef<THREE.Mesh>(null);
  const texture = useImageTexture(exhibit.image);
  const reduced = useReducedMotion();
  const { material, uniforms } = useMemo(() => createMemoryMaterial({ displace: 0.42, shade: 1 }), []);
  const faded = useRef(restoring ? 1 : 0);

  useEffect(() => {
    setMemoryMap(uniforms, texture);
    if (texture) onReady();
  }, [texture, uniforms, onReady]);
  useEffect(() => () => material.dispose(), [material]);

  useFrame((state, dt) => {
    const m = mesh.current;
    if (!m) return;
    // the memory comes back over ~1.6 s, in step with the flat image's restoration
    faded.current = Math.max(0, faded.current - dt / 1.6);
    uniforms.uFaded.value = reduced ? 0 : faded.current;
    if (!reduced) uniforms.uTime.value = state.clock.elapsedTime;
    // idle sway until the visitor takes over
    const t = state.clock.elapsedTime;
    const gx = rot.touched || reduced ? rot.target.x : Math.sin(t * 0.5) * 0.12;
    const gy = rot.touched || reduced ? rot.target.y : Math.sin(t * 0.35) * 0.24;
    const k = reduced ? 1 : 1 - Math.exp(-dt * 6);
    m.rotation.x += (gx - m.rotation.x) * k;
    m.rotation.y += (gy - m.rotation.y) * k;
  });

  return (
    <mesh ref={mesh} material={material}>
      <planeGeometry args={[W, H, 160, 90]} />
    </mesh>
  );
}

export default function ReliefViewer({ exhibit, restoring, onReady }: { exhibit: Exhibit; restoring: boolean; onReady: () => void }) {
  const rot = useMemo<Rotation>(() => ({ target: new THREE.Vector2(), touched: false }), []);
  const drag = useRef<{ x: number; y: number; rx: number; ry: number } | null>(null);
  const reduced = useReducedMotion();
  const clamp = () => {
    rot.target.x = THREE.MathUtils.clamp(rot.target.x, -LIMIT.x, LIMIT.x);
    rot.target.y = THREE.MathUtils.clamp(rot.target.y, -LIMIT.y, LIMIT.y);
  };

  return (
    <div
      tabIndex={0}
      role="group"
      aria-roledescription="image en relief"
      aria-label={`${exhibit.imageAlt}. Image en relief : flèches pour la faire pivoter.`}
      className="absolute inset-0 cursor-grab touch-pan-y active:cursor-grabbing"
      onKeyDown={(e) => {
        const step = 0.12;
        const map: Record<string, [number, number]> = { ArrowLeft: [0, -step], ArrowRight: [0, step], ArrowUp: [-step, 0], ArrowDown: [step, 0] };
        const d = map[e.key];
        if (!d) return;
        e.preventDefault();
        rot.touched = true;
        rot.target.x += d[0];
        rot.target.y += d[1];
        clamp();
      }}
      onPointerDown={(e) => {
        rot.touched = true;
        drag.current = { x: e.clientX, y: e.clientY, rx: rot.target.x, ry: rot.target.y };
        e.currentTarget.setPointerCapture(e.pointerId);
      }}
      onPointerMove={(e) => {
        const d = drag.current;
        if (!d) return;
        rot.target.y = d.ry + (e.clientX - d.x) * 0.006;
        rot.target.x = d.rx + (e.clientY - d.y) * 0.004;
        clamp();
      }}
      onPointerUp={() => (drag.current = null)}
    >
      <Canvas
        camera={{ position: [0, 0, 3.15], fov: 38 }}
        dpr={[1, 2]}
        frameloop={reduced ? "demand" : "always"}
        gl={{ antialias: true }}
        aria-hidden="true"
      >
        <color attach="background" args={["#04060c"]} />
        <Relief exhibit={exhibit} restoring={restoring} rot={rot} onReady={onReady} />
        {!reduced && <Sparkles count={40} scale={[4, 2.4, 1.5]} size={2} speed={0.3} color="#bae6fd" opacity={0.5} />}
      </Canvas>
    </div>
  );
}
