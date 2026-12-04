// The museum corridor in WebGL: gallery architecture, distance-culled stations updated in a
// single frame loop, async shader warm-up, and smooth arrival inside the corridor.
import { Suspense, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { Environment, PerformanceMonitor, useGLTF } from "@react-three/drei";
import * as THREE from "three";
import { frugalRenderer } from "../../../three/renderer";
import { useReducedMotion } from "../../../hooks/useReducedMotion";
import type { Wing } from "../../../lib/era";
import {
  ENTRY_Z,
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
import { ExhibitStation, type StationRuntime } from "./ExhibitStation";
import { texturesOf, upload, uploadSome } from "./gpu";
import { useWingMaterials } from "./useWingMaterials";

const SPOTS = 4;
const WARM = new THREE.Color("#fff5e4");
const COOL = new THREE.Color("#e6f4ff");
const FOG_PAST = new THREE.Color("#1f1c18");
const FOG_FUTURE = new THREE.Color("#070b14");

/** Visibility window along Z relative to camera (metres ahead / behind). */
const VISIBLE_AHEAD = 66;
const VISIBLE_BEHIND = 7;
const SPIN_RANGE = 28;
const PLAQUE_RANGE = 22;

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

  const order = useMemo(() => [...stations], [stations]);
  const lastZ = useRef(Infinity);
  useFrame(() => {
    if (Math.abs(camera.position.z - lastZ.current) < 0.25) return;
    lastZ.current = camera.position.z;
    const z = camera.position.z - 2;
    const near = order.sort((a, b) => Math.abs(a.z - z) - Math.abs(b.z - z));
    lights.forEach((l, i) => {
      const s = near[i];
      if (!s) {
        l.intensity = 0;
        return;
      }
      const model = !!s.exhibit.model3d;
      l.position.set(s.side * (HALF_WIDTH - 2.6), HEIGHT - 0.3, s.z + 0.6);
      l.target.position.set(
        model ? s.side * (HALF_WIDTH - 1.75) : s.side * HALF_WIDTH,
        model ? 1.6 : s.artY,
        s.z,
      );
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

/** Single useFrame director driving culling, shader uniforms, and vitrine rotation for all stations. */
function StationDirector({
  runtimes,
  onReady,
}: {
  runtimes: React.RefObject<Map<string, StationRuntime>>;
  onReady: () => void;
}) {
  const { gl, scene, camera } = useThree();
  const reduced = useReducedMotion();
  const compiledCount = useRef(0);
  const uploadedRoots = useRef<WeakSet<THREE.Object3D>>(new WeakSet());
  const announcedReady = useRef(false);

  useFrame((state, rawDt) => {
    uploadSome(gl, 2);
    const dt = Math.min(rawDt, 0.05);
    const camZ = camera.position.z;
    const elapsed = state.clock.elapsedTime;
    const fadeLerp = reduced ? 1 : 1 - Math.exp(-dt * 2.5);
    const edgeLerp = 1 - Math.exp(-dt * 6);

    const map = runtimes.current;
    for (const rt of map.values()) {
      if (rt.root && !uploadedRoots.current.has(rt.root)) {
        uploadedRoots.current.add(rt.root);
        for (const tex of texturesOf(rt.root)) void upload(gl, tex);
      }
      if (rt.spin && !uploadedRoots.current.has(rt.spin)) {
        uploadedRoots.current.add(rt.spin);
        for (const tex of texturesOf(rt.spin)) void upload(gl, tex);
      }
    }
    if (map.size !== compiledCount.current && map.size > 0) {
      compiledCount.current = map.size;
      void gl.compileAsync(scene, camera).catch(() => {});
    }
    if (!announcedReady.current && map.size > 0) {
      announcedReady.current = true;
      onReady();
    }

    for (const rt of map.values()) {
      const root = rt.root;
      if (!root) continue;

      const dz = camZ - rt.z;
      const visible = dz >= -VISIBLE_BEHIND && dz <= VISIBLE_AHEAD;
      if (root.visible !== visible) {
        root.visible = visible;
      }
      if (!visible) continue;

      const targetFaded = rt.faded ? 1 : 0;
      rt.uniforms.uFaded.value += (targetFaded - rt.uniforms.uFaded.value) * fadeLerp;
      if (!reduced && rt.faded) {
        rt.uniforms.uTime.value = elapsed;
      }

      if (rt.edge) {
        const glow = rt.archives ? (rt.active ? 0.28 : 0) : rt.active ? 1 : 0.45;
        rt.edge.opacity += (glow - rt.edge.opacity) * edgeLerp;
      }

      if (rt.spin && !reduced && dz >= -2 && dz <= SPIN_RANGE) {
        rt.spin.rotation.y += dt * 0.35;
      }

      if (rt.plaque) {
        const showPlaque = dz >= -2 && dz <= PLAQUE_RANGE;
        if (rt.plaque.visible !== showPlaque) {
          rt.plaque.visible = showPlaque;
        }
      }
    }
  });

  return null;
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

  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const goal = focus ? stationView(focus) : walkView(walk.current);
    if (!started.current) {
      started.current = true;
      const startZ = reduced
        ? goal.position.z
        : Math.min(ENTRY_Z + 2.2, goal.position.z + 2.2);
      camera.position.set(goal.position.x, goal.position.y + (reduced ? 0 : 0.2), startZ);
      look.current.copy(goal.target);
    }
    const k = reduced ? 1 : 1 - Math.exp(-dt * 5.2);
    camera.position.lerp(goal.position, k);
    look.current.lerp(goal.target, k);
    const target = aim.copy(look.current);
    if (!reduced && !focus) {
      target.x += pointer.x * 1.8;
      target.y += pointer.y * 0.65;
    }
    camera.lookAt(target);

    const t =
      layout.threshold === null
        ? wingAt(layout, 0) === "archives"
          ? 0
          : 1
        : THREE.MathUtils.smoothstep(layout.threshold - camera.position.z, -6, 6);
    const fog = scene.fog as THREE.FogExp2 | null;
    if (fog) fog.color.copy(FOG_PAST).lerp(FOG_FUTURE, t);
    if (scene.background instanceof THREE.Color) {
      scene.background.copy(FOG_PAST).lerp(FOG_FUTURE, t);
    }

    onDepth?.(camera.position.z);
    const wing = wingAt(layout, camera.position.z);
    if (wing !== lastWing.current) {
      lastWing.current = wing;
      onWing(wing);
    }
  });
  return null;
}

function Decor({
  url,
  position,
  size,
  rotation = 0,
}: {
  url: string;
  position: [number, number, number];
  size: number;
  rotation?: number;
}) {
  const { scene } = useGLTF(url);
  const m = useWingMaterials(position[2] > 0 ? "archives" : "observatoire");
  const { object, scale, offset } = useMemo(() => {
    const cloned = scene.clone(true);
    const box = new THREE.Box3().setFromObject(cloned);
    const s = size / Math.max(...box.getSize(new THREE.Vector3()).toArray());
    const c = box.getCenter(new THREE.Vector3());
    return {
      object: cloned,
      scale: s,
      offset: new THREE.Vector3(-c.x * s, -box.min.y * s, -c.z * s),
    };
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
  onDepth?: (z: number) => void;
  children?: ReactNode;
}

export default function MuseumScene({
  layout,
  focusedId,
  hoveredId,
  accent,
  walk,
  isVisited,
  withWhale,
  onHover,
  onSelect,
  onWing,
  onDepth,
  children,
}: MuseumSceneProps) {
  const focus = layout.stations.find((s) => s.exhibit.id === focusedId) ?? null;
  const hasArchives = layout.segments.some((s) => s.wing === "archives");
  const activeId = hoveredId ?? focusedId;

  const [dpr, setDpr] = useState(1.25);
  const [sceneReady, setSceneReady] = useState(false);
  const runtimes = useRef<Map<string, StationRuntime>>(new Map());

  const registerRuntime = useCallback((id: string, rt: StationRuntime | null) => {
    if (rt) runtimes.current.set(id, rt);
    else runtimes.current.delete(id);
  }, []);

  const markReady = useCallback(() => setSceneReady(true), []);

  return (
    <div className="relative h-full w-full">
      <Canvas
        camera={{ fov: 55, near: 0.15, far: 210, position: [0, 2.2, OVERVIEW_Z + 1.5] }}
        dpr={dpr}
        gl={{
          antialias: true,
          powerPreference: "high-performance",
          toneMapping: THREE.NeutralToneMapping,
          toneMappingExposure: 0.94,
        }}
        onCreated={frugalRenderer}
        aria-hidden="true"
      >
        <PerformanceMonitor
          onDecline={() => setDpr(0.9)}
          onIncline={() => setDpr(1.35)}
        />
        <color attach="background" args={["#1f1c18"]} />
        <fogExp2 attach="fog" args={["#1f1c18", 0.0085]} />
        <Suspense fallback={null}>
          <Environment
            files="/hdr/studio.hdr"
            background={false}
            environmentIntensity={0.42}
          />
        </Suspense>
        <hemisphereLight args={["#eef0f4", "#181512", 0.52]} />
        <Suspense fallback={null}>
          <Architecture layout={layout} accent={accent} />
          {layout.stations.map((s) => (
            <ExhibitStation
              key={s.exhibit.id}
              station={s}
              faded={!isVisited(s.exhibit.id)}
              active={s.exhibit.id === activeId}
              accent={accent}
              onHover={onHover}
              onSelect={onSelect}
              registerRuntime={registerRuntime}
            />
          ))}
          {hasArchives && (
            <Suspense fallback={null}>
              <Decor
                url="/models/decor/marble_bust.glb"
                position={[-3.6, 0, 5.4]}
                size={0.7}
                rotation={0.7}
              />
            </Suspense>
          )}
          {withWhale && (
            <Suspense fallback={null}>
              <Decor
                url="/models/decor/bronze_whale.glb"
                position={[0, 0, layout.endZ + 2.2]}
                size={1.4}
                rotation={Math.PI / 2}
              />
            </Suspense>
          )}
          {children}
          <StationDirector runtimes={runtimes} onReady={markReady} />
        </Suspense>
        <SpotPool stations={layout.stations} />
        <Rig
          layout={layout}
          focus={focus}
          walk={walk}
          onWing={onWing}
          onDepth={onDepth}
        />
      </Canvas>

      {!sceneReady && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 grid place-items-center bg-void/75 backdrop-blur-sm transition-opacity duration-300"
        >
          <p className="glass rounded-full px-5 py-2.5 font-mono text-xs text-muted">
            Ouverture du couloir temporel 2006 → 2046…
          </p>
        </div>
      )}
    </div>
  );
}
