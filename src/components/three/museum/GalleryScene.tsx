// The whole museum in one canvas: the rotunda, the five theme wings, one bay per exhibit, real
// spotlights on the exhibits nearest the visitor, and the visitor (Navigator / InspectRig).
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { THEMES, ROTUNDA } from "../../../design/themes";
import { bayPoints, EYE, isWalkable, type BayPlan, type MuseumPlan } from "../../../three/museumPlan";
import { Bay } from "./Bay";
import { InspectRig, Navigator, Reticle } from "./Navigator";
import { useNav, type InspectMode, type Nav } from "./nav";
import { Rotunda } from "./Rotunda";
import { Wing, type FloorHandlers } from "./Wing";

const SPOTS = 6;
/** the nearest spotlights also cast shadows (vitrines, benches, the visitor's way) */
const SHADOWED = 3;

/** Phones and tablets get the plain renderer: no ambient occlusion, bloom or shadows. */
const RICH = typeof window === "undefined" || !window.matchMedia?.("(pointer: coarse)").matches;
/** development: ?fx=ao,shadows,bloom keeps only those effects, to compare */
const FX = import.meta.env.DEV && typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("fx") : null;
const fx = (name: string) => RICH && (FX === null || FX.split(",").includes(name));

/**
 * A fixed pool of real spotlights, moved every frame onto the bays nearest the visitor (those of
 * the room they stand in first): every exhibit you look at is lit like in a gallery, and the
 * number of lights never changes, so shaders never recompile while walking.
 */
function SpotPool({ plan, nav }: { plan: MuseumPlan; nav: Nav }) {
  const { scene, camera } = useThree();
  const lights = useMemo(
    () =>
      Array.from({ length: SPOTS }, () => {
        const l = new THREE.SpotLight("#fff6ea", 0, 10, 0.42, 0.75, 1.3);
        scene.add(l.target);
        return l;
      }),
    [scene],
  );
  useLayoutEffect(() => {
    lights.forEach((l, i) => {
      // decided once: a light that starts or stops casting shadows recompiles every material
      l.castShadow = fx("shadows") && i < SHADOWED;
      l.shadow.mapSize.set(1024, 1024);
      l.shadow.bias = -0.0004;
      l.shadow.normalBias = 0.03;
      l.shadow.camera.near = 0.5;
      l.shadow.camera.far = 10;
    });
  }, [lights]);
  useEffect(
    () => () => {
      for (const l of lights) {
        scene.remove(l.target);
        l.dispose();
      }
    },
    [lights, scene],
  );
  const points = useMemo(() => plan.bays.map((b) => ({ b, p: bayPoints(b) })), [plan]);
  const colors = useMemo(() => new Map(plan.bays.map((b) => [b, new THREE.Color(THEMES[b.room][b.era].light)])), [plan]);

  useFrame(() => {
    const zone = nav.get().zone;
    const here = zone.kind === "wing" ? zone.wing : -1;
    const near = points
      .map((x) => ({ ...x, d: x.p.target.distanceTo(camera.position) + (x.b.wing === here ? 0 : 6) }))
      .sort((a, b) => a.d - b.d)
      .slice(0, SPOTS);
    lights.forEach((l, i) => {
      const s = near[i];
      if (!s) {
        l.intensity = 0;
        return;
      }
      l.position.copy(s.p.light);
      l.target.position.copy(s.p.target);
      const c = colors.get(s.b);
      if (c) l.color.copy(c);
      l.intensity = 70;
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

function Bays({ plan, nav, isVisited, onSelect }: { plan: MuseumPlan; nav: Nav; isVisited: (id: string) => boolean; onSelect: (id: string, mode: InspectMode) => void }) {
  const snap = useNav(nav);
  const onHover = useCallback((id: string | null) => nav.set({ hover: id }), [nav]);
  const visible = (b: BayPlan) => snap.zone.kind === "rotunda" || (snap.zone.kind === "wing" && snap.zone.wing === b.wing);
  return (
    <>
      {plan.bays.map((b) => (
        <group key={b.exhibit.id} visible={visible(b)}>
          <Suspense fallback={null}>
            <Bay
              bay={b}
              faded={!isVisited(b.exhibit.id)}
              active={b.exhibit.id === (snap.hover ?? snap.focus)}
              inspecting={snap.inspect?.id === b.exhibit.id ? snap.inspect.mode : null}
              onHover={onHover}
              onSelect={onSelect}
            />
          </Suspense>
        </group>
      ))}
    </>
  );
}

function Wings({ plan, nav, onFloor }: { plan: MuseumPlan; nav: Nav; onFloor: FloorHandlers }) {
  const snap = useNav(nav);
  return (
    <>
      {plan.wings.map((w) => (
        <group key={w.room} visible={snap.zone.kind === "rotunda" || (snap.zone.kind === "wing" && snap.zone.wing === w.index)}>
          <Wing wing={w} onFloor={onFloor} />
        </group>
      ))}
    </>
  );
}

/**
 * Gallery objects cast shadows (vitrines, models, benches, plants), every opaque surface receives
 * them. Set on each mesh once, the first time it is seen, before it is first drawn.
 */
function ShadowFlags() {
  const scene = useThree((s) => s.scene);
  useFrame(() => {
    if (!RICH) return;
    scene.traverse((o) => {
      const m = o as THREE.Mesh;
      if (!m.isMesh || m.userData.shadowed) return;
      m.userData.shadowed = true;
      const mat = m.material as THREE.Material;
      if (mat.transparent || (mat as THREE.MeshBasicMaterial).isMeshBasicMaterial) return;
      m.receiveShadow = true;
      let p: THREE.Object3D | null = m;
      while (p && !p.userData.casts) p = p.parent;
      m.castShadow = !!p;
    });
  });
  return null;
}

/** Development only: the renderer and scene on window.__museum, to measure them from the console. */
function DevProbe({ nav }: { nav: Nav }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    if (!import.meta.env.DEV) return;
    (window as unknown as { __museum?: unknown }).__museum = { gl, scene, camera, THREE, nav };
  }, [gl, scene, camera, nav]);
  return null;
}

export interface GallerySceneProps {
  nav: Nav;
  isVisited: (id: string) => boolean;
  onSelect: (id: string, mode: InspectMode) => void;
  /** a hidden element that receives the camera pose as data-* attributes (tests, debugging) */
  debug?: RefObject<HTMLElement | null>;
  /** more of the museum, inside the same canvas (the défis' stations in the rotunda) */
  children?: ReactNode;
}

export default function GalleryScene({ nav, isVisited, onSelect, debug, children }: GallerySceneProps) {
  const plan = nav.plan;
  const onFloor = useMemo<FloorHandlers>(
    () => ({
      onPointerMove: (e: ThreeEvent<PointerEvent>) => {
        e.stopPropagation();
        nav.reticle.point.copy(e.point);
        nav.reticle.visible = isWalkable(plan, e.point.x, e.point.z) && !e.buttons;
        document.body.style.cursor = nav.reticle.visible ? "pointer" : "";
      },
      onPointerOut: () => {
        nav.reticle.visible = false;
        document.body.style.cursor = "";
      },
      onClick: (e: ThreeEvent<MouseEvent>) => {
        e.stopPropagation();
        if (e.delta > 6 || nav.get().inspect) return; // a drag to look around, not a click
        nav.set({ focus: null });
        nav.goTo(e.point.x, e.point.z);
      },
    }),
    [nav, plan],
  );
  const start = nav.pose;

  return (
    <Canvas
      // a portrait phone sees the same width of wall as a laptop, not a slit
      camera={{ fov: typeof window !== "undefined" && window.innerHeight > window.innerWidth ? 80 : 62, near: 0.05, far: 80, position: [start.x, EYE, start.z] }}
      dpr={[1, 1.5]}
      gl={{ antialias: !RICH, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.95 }}
      shadows={RICH ? { enabled: true, type: THREE.PCFShadowMap } : false}
      aria-hidden="true"
      onPointerMissed={() => {
        nav.reticle.visible = false;
      }}
    >
      <color attach="background" args={[ROTUNDA.fog]} />
      <fogExp2 attach="fog" args={[ROTUNDA.fog, 0.022]} />
      <Suspense fallback={null}>
        <Environment files="/hdr/studio.hdr" background={false} environmentIntensity={0.38} />
      </Suspense>
      {/* a low fill: the spotlights, not the room, should light the exhibits */}
      <hemisphereLight args={["#f2efe8", "#1a1815", 0.34]} />
      <Suspense fallback={null}>
        <Rotunda plan={plan} onFloor={onFloor} />
        <Wings plan={plan} nav={nav} onFloor={onFloor} />
        <Bays plan={plan} nav={nav} isVisited={isVisited} onSelect={onSelect} />
      </Suspense>
      <Suspense fallback={null}>{children}</Suspense>
      <SpotPool plan={plan} nav={nav} />
      <Navigator nav={nav} debug={debug} />
      <InspectRig nav={nav} />
      <Reticle nav={nav} />
      <DevProbe nav={nav} />
      <ShadowFlags />
      {RICH && (
        <EffectComposer multisampling={4}>
          {/* contact shadows in every corner, under every case: what gives the rooms their depth */}
          {fx("ao") ? <N8AO aoRadius={1.1} distanceFalloff={0.8} intensity={2.4} quality="medium" halfRes /> : <></>}
          {/* only what is brighter than white glows: the lines of light, the fixtures, the timeline */}
          {fx("bloom") ? <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.15} intensity={0.55} /> : <></>}
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
          <Vignette offset={0.28} darkness={0.42} />
        </EffectComposer>
      )}
    </Canvas>
  );
}
