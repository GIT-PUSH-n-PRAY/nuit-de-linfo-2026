// The museum in WebGL: the gallery architecture, one station per exhibit, real image-based light
// from the Poly Haven museum HDRI, warm gallery spots, fog that turns from warm (archives) to
// cool (observatory) as the visitor walks through 2026.
import { Suspense, useEffect, useMemo, useRef, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { frugalRenderer } from "../../../three/renderer";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import type { Wing } from "../../../lib/era";
import {
  HALF_WIDTH,
  HEIGHT,
  OVERVIEW_Z,
  stationView,
  walkView,
  wingAt,
  type MuseumLayout,
  type Station,
} from "../../../three/museumLayout";
import { Architecture } from "./Architecture";
import { ExhibitStation } from "./ExhibitStation";
import { useWingMaterials } from "./useWingMaterials";

const SPOTS = 4;
const WARM = new THREE.Color("#fff5e4");
const COOL = new THREE.Color("#e6f4ff");
const FOG_PAST = new THREE.Color("#1b1916");
const FOG_FUTURE = new THREE.Color("#05070d");

/**
 * A fixed pool of spotlights that moves to the exhibits nearest the camera: the lighting of a
 * real gallery on every exhibit you are close to, without recompiling shaders as you walk.
 */
function SpotPool({ stations }: { stations: Station[] }) {
  const { scene, camera } = useThree();
  const lights = useMemo(
    () =>
      Array.from({ length: SPOTS }, () => {
        const l = new THREE.SpotLight("#fff3db", 0, 11, 0.5, 0.65, 1.6);
        scene.add(l.target);
        return l;
      }),
    [scene],
  );
  useEffect(
    () => () => {
      for (const l of lights) {
        scene.remove(l.target);
        l.dispose();
      }
    },
    [lights, scene],
  );

  // GS-3D-01/02: sorted in place, and only when the camera has moved along the hall
  const order = useMemo(() => [...stations], [stations]);
  const lastZ = useRef(Infinity);
  useFrame(() => {
    if (Math.abs(camera.position.z - lastZ.current) < 0.1) return;
    lastZ.current = camera.position.z;
    const z = camera.position.z - 2;
    // greenskill-ok GS-3D-02: in-place sort, only when the camera has moved 10 cm
    const near = order.sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z));
    lights.forEach((l, i) => {
      const s = near[i];
      if (!s) {
        l.intensity = 0;
        return;
      }
      const model = !!s.exhibit.model3d;
      l.position.set(s.side * (HALF_WIDTH - 2.6), HEIGHT - 0.3, s.z + 0.6);
      l.target.position.set(model ? s.side * (HALF_WIDTH - 1.75) : s.side * HALF_WIDTH, model ? 1.6 : s.artY, s.z);
      l.color.copy(s.wing === "archives" ? WARM : COOL);
      l.intensity = 38;
    });
  });

  return (
    <>
      {lights.map((l, i) => (
        <primitive key={i} object={l} />
      ))}
    </>
  );
}

interface RigProps {
  layout: MuseumLayout;
  focus: Station | null;
  walk: React.RefObject<number>;
  onWing: (wing: Wing) => void;
  onDepth?: (z: number) => void;
}

function Rig({ layout, focus, walk, onWing, onDepth }: RigProps) {
  const { camera, pointer, scene } = useThree();
  const reduced = useReducedMotion();
  const look = useRef(new THREE.Vector3());
  const aim = useMemo(() => new THREE.Vector3(), []);
  const lastWing = useRef<Wing | null>(null);
  const started = useRef(false);

  useFrame((_, dt) => {
    const goal = focus ? stationView(focus) : walkView(walk.current);
    if (!started.current) {
      // arrival: start a few steps back and dolly in (instantly with reduced motion)
      started.current = true;
      // greenskill-ok GS-3D-01: runs once, on the first frame (started guard)
      camera.position.copy(goal.position).add(new THREE.Vector3(0, 0.5, reduced ? 0 : 7));
      look.current.copy(goal.target);
    }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 2.4);
    camera.position.lerp(goal.position, k);
    look.current.lerp(goal.target, k);
    const target = aim.copy(look.current);
    if (!reduced && !focus) {
      target.x += pointer.x * 2.2;
      target.y += pointer.y * 0.8;
    }
    camera.lookAt(target);

    // warm air in the archives, cold night in the observatory
    const t = layout.threshold === null ? (wingAt(layout, 0) === "archives" ? 0 : 1) : THREE.MathUtils.smoothstep(layout.threshold - camera.position.z, -3, 3);
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog) fog.color.copy(FOG_PAST).lerp(FOG_FUTURE, t);
    if (scene.background instanceof THREE.Color) scene.background.copy(FOG_PAST).lerp(FOG_FUTURE, t);

    onDepth?.(camera.position.z);
    const wing = wingAt(layout, camera.position.z);
    if (wing !== lastWing.current) {
      lastWing.current = wing;
      onWing(wing);
    }
  });
  return null;
}

/** Decor from the CC0 collection: a marble bust at the archives' entrance, a bronze whale at the end. */
function Decor({ url, position, size, rotation = 0 }: { url: string; position: [number, number, number]; size: number; rotation?: number }) {
  const { scene } = useGLTF(url);
  const m = useWingMaterials(position[2] > 0 ? "archives" : "observatoire");
  const { object, scale, offset } = useMemo(() => {
    const object = scene.clone(true);
    const box = new THREE.Box3().setFromObject(object);
    const s = size / Math.max(...box.getSize(new THREE.Vector3()).toArray());
    const c = box.getCenter(new THREE.Vector3());
    return { object, scale: s, offset: new THREE.Vector3(-c.x * s, -box.min.y * s, -c.z * s) };
  }, [scene, size]);
  return (
    <group position={position} rotation={[0, rotation, 0]}>
      <mesh material={m.wall} position={[0, 0.45, 0]}>
        <boxGeometry args={[0.8, 0.9, 0.8]} />
      </mesh>
      <group position={[offset.x, 0.9 + offset.y, offset.z]} scale={scale}>
        <primitive object={object} />
      </group>
    </group>
  );
}

export interface MuseumSceneProps {
  layout: MuseumLayout;
  focusedId: string | null;
  hoveredId: string | null;
  accent: string;
  walk: React.RefObject<number>;
  isVisited: (id: string) => boolean;
  withWhale: boolean;
  onHover: (id: string | null) => void;
  onSelect: (id: string) => void;
  onWing: (wing: Wing) => void;
  /** the camera's depth, every frame (the timeline turns it into a year) */
  onDepth?: (z: number) => void;
  /** extra scenery inside the canvas */
  children?: ReactNode;
}

export default function MuseumScene({ layout, focusedId, hoveredId, accent, walk, isVisited, withWhale, onHover, onSelect, onWing, onDepth, children }: MuseumSceneProps) {
  const focus = layout.stations.find((s) => s.exhibit.id === focusedId) ?? null;
  const hasArchives = layout.segments.some((s) => s.wing === "archives");
  return (
    <Canvas
      camera={{ fov: 55, near: 0.1, far: 120, position: [0, 2.2, OVERVIEW_Z + 7] }}
      dpr={[1, 1.5]}
      gl={{ antialias: true, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.9 }}
      onCreated={frugalRenderer}
      aria-hidden="true"
    >
      <color attach="background" args={["#1b1916"]} />
      <fogExp2 attach="fog" args={["#1b1916", 0.019]} />
      <Suspense fallback={null}>
        <Environment files="/hdr/studio.hdr" background={false} environmentIntensity={0.4} />
      </Suspense>
      <hemisphereLight args={["#eef0f4", "#14110e", 0.45]} />
      <Suspense fallback={null}>
        <Architecture layout={layout} accent={accent} />
        {layout.stations.map((s) => (
          <Suspense key={s.exhibit.id} fallback={null}>
            <ExhibitStation
              station={s}
              faded={!isVisited(s.exhibit.id)}
              active={s.exhibit.id === (hoveredId ?? focusedId)}
              accent={accent}
              onHover={onHover}
              onSelect={onSelect}
            />
          </Suspense>
        ))}
        {hasArchives && (
          <Suspense fallback={null}>
            <Decor url="/models/decor/marble_bust.glb" position={[-3.3, 0, 4.2]} size={0.7} rotation={0.7} />
          </Suspense>
        )}
        {withWhale && (
          <Suspense fallback={null}>
            <Decor url="/models/decor/bronze_whale.glb" position={[0, 0, layout.endZ + 2.2]} size={1.4} rotation={Math.PI / 2} />
          </Suspense>
        )}
        {children}
      </Suspense>
      <SpotPool stations={layout.stations} />
      <Rig layout={layout} focus={focus} walk={walk} onWing={onWing} onDepth={onDepth} />
    </Canvas>
  );
}
