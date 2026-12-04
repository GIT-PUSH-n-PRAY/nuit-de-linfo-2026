// The whole museum in one canvas: the rotunda, the five theme wings, one bay per exhibit, real
// spotlights on the exhibits nearest the visitor, and the visitor (Navigator / InspectRig).
import { Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, PerformanceMonitor } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { THEMES, ROTUNDA } from "../../../design/themes";
import { bayPoints, EYE, isWalkable, type MuseumPlan } from "../../../three/museumPlan";
import { bayCorners, portalOf, seenThrough, throughPortal } from "../../../three/culling";
import { Bay } from "./Bay";
import { InspectRig, Navigator, Reticle } from "./Navigator";
import { useNav, type InspectMode, type Nav } from "./nav";
import { ENV_FILE, preloadMuseum } from "./preload";
import { texturesOf, upload, uploadSome } from "./gpu";
import { flagShadows, RICH } from "./quality";
import { Rotunda } from "./Rotunda";
import { Wing, type FloorHandlers } from "./Wing";

const SPOTS = 6;
/** the nearest spotlights also cast shadows (vitrines, benches, the visitor's way) */
const SHADOWED = 3;

/** development: ?fx=ao,shadows,bloom keeps only those effects, to compare */
const FX = import.meta.env.DEV && typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("fx") : null;
/** the sharpest the canvas renders: the screen's own density, up to 1.5 */
const MAX_DPR = typeof window === "undefined" ? 1 : Math.min(Math.max(window.devicePixelRatio || 1, 1), 1.5);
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

type Register = (key: string, g: THREE.Group | null) => void;

function Bays({ plan, nav, isVisited, onSelect, register }: { plan: MuseumPlan; nav: Nav; isVisited: (id: string) => boolean; onSelect: (id: string, mode: InspectMode) => void; register: Register }) {
  const snap = useNav(nav);
  const onHover = useCallback((id: string | null) => nav.set({ hover: id }), [nav]);
  return (
    <>
      {plan.bays.map((b) => (
        // shown or hidden every frame by Culler
        <group key={b.exhibit.id} ref={(g) => register(`bay:${b.exhibit.id}`, g)}>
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

function Wings({ plan, onFloor, register }: { plan: MuseumPlan; onFloor: FloorHandlers; register: Register }) {
  return (
    <>
      {plan.wings.map((w) => (
        <group key={w.room} ref={(g) => register(`wing:${w.index}`, g)}>
          <Wing wing={w} onFloor={onFloor} />
        </group>
      ))}
    </>
  );
}

/**
 * Draws only what can be seen. In a wing: that wing and its bays (the rotunda behind stays, it is
 * always in view through the doorway). In the rotunda: the wings whose doorway, or its reflection in
 * the mirror floor, is on screen, and in those, the bays that can be seen through the doorway from
 * the eye or from its reflection (see three/culling.ts). Nothing that would show is ever hidden.
 */
function Culler({ plan, nav, groups }: { plan: MuseumPlan; nav: Nav; groups: Map<string, THREE.Group> }) {
  const camera = useThree((s) => s.camera);
  const data = useMemo(
    () =>
      plan.wings.map((w) => {
        const portal = portalOf(w);
        const mirrored = portal.frame.clone();
        mirrored.min.y = -portal.frame.max.y;
        mirrored.max.y = 0;
        return { w, portal, mirrored, bays: w.bays.map((b) => ({ id: b.exhibit.id, corners: bayCorners(b) })) };
      }),
    [plan],
  );
  const tmp = useMemo(() => ({ frustum: new THREE.Frustum(), m: new THREE.Matrix4(), eye: new THREE.Vector3(), low: new THREE.Vector3() }), []);
  useFrame(() => {
    const zone = nav.get().zone;
    camera.updateMatrixWorld();
    tmp.frustum.setFromProjectionMatrix(tmp.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    camera.getWorldPosition(tmp.eye);
    tmp.low.set(tmp.eye.x, -tmp.eye.y, tmp.eye.z);
    for (const { w, portal, mirrored, bays } of data) {
      let on: boolean;
      let eyePlanes: THREE.Plane[] | null = null;
      let lowPlanes: THREE.Plane[] | null = null;
      if (zone.kind === "rotunda") {
        on = tmp.frustum.intersectsBox(portal.frame) || tmp.frustum.intersectsBox(mirrored);
        if (on) {
          eyePlanes = throughPortal(tmp.eye, portal);
          lowPlanes = eyePlanes && throughPortal(tmp.low, portal);
        }
      } else on = zone.kind === "wing" && zone.wing === w.index;
      const wing = groups.get(`wing:${w.index}`);
      if (wing) wing.visible = on;
      for (const b of bays) {
        const g = groups.get(`bay:${b.id}`);
        if (g) g.visible = on && (seenThrough(eyePlanes, b.corners) || seenThrough(lowPlanes, b.corners));
      }
    }
  });
  return null;
}

/** textures uploaded to the GPU per frame while warming up: small enough never to drop a frame */
const UPLOADS_PER_FRAME = 2;

/** how long the scene must stop growing (models arriving) before the rest is prepared */
const SETTLE_S = 1.5;

/**
 * Gets every room ready before the visitor walks into it.
 *
 * three.js compiles a material's shader the first time it is drawn, and uploads a texture the
 * first time it is seen: objects in the rooms you are not in, or behind you, were prepared on the
 * spot when you turned to them (a one-second freeze entering the first room). New objects are
 * prepared as they arrive (see Prepared); here, once loading has settled, every room (each child
 * of the scene, one per frame) is compiled with its hidden parts, and its textures are queued for
 * upload, a couple per frame.
 *
 * Also sets the shadow flags of each new mesh before it is first drawn.
 */
function Warmup() {
  const { gl, scene, camera } = useThree();
  const s = useRef({ meshes: 0, changedAt: 0, warmedMeshes: 0, todo: [] as THREE.Object3D[] });
  useFrame(({ clock }) => {
    const st = s.current;
    let meshes = 0;
    scene.traverse((o) => {
      if (!(o as THREE.Mesh).isMesh) return;
      meshes++;
      flagShadows(o);
    });
    if (meshes !== st.meshes) {
      st.meshes = meshes;
      st.changedAt = clock.elapsedTime;
    }
    if (meshes > st.warmedMeshes && clock.elapsedTime - st.changedAt > SETTLE_S) {
      st.warmedMeshes = meshes;
      st.todo = [...scene.children];
    }
    const next = st.todo.shift();
    if (next) {
      const hidden: THREE.Object3D[] = [];
      next.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
      });
      // compile() runs synchronously inside compileAsync, before the objects are hidden again
      gl.compileAsync(next, camera, scene).catch(() => {});
      for (const o of hidden) o.visible = false;
      for (const t of texturesOf(next)) void upload(gl, t);
    }
    uploadSome(gl, UPLOADS_PER_FRAME);
  });
  return null;
}

/** Development (or ?probe): the renderer and scene on window.__museum, to measure them from the console. */
function DevProbe({ nav }: { nav: Nav }) {
  const { gl, scene, camera } = useThree();
  useEffect(() => {
    // ?probe also exposes them in a production build, to measure loading and frame times
    if (!import.meta.env.DEV && !window.location.search.includes("probe")) return;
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
  const groups = useMemo(() => new Map<string, THREE.Group>(), []);
  const register = useCallback<Register>((key, g) => void (g ? groups.set(key, g) : groups.delete(key)), [groups]);
  preloadMuseum();
  // full resolution, lowered only while the device cannot keep up (and raised again when it can)
  const [dpr, setDpr] = useState(MAX_DPR);

  return (
    <Canvas
      // a portrait phone sees the same width of wall as a laptop, not a slit
      camera={{ fov: typeof window !== "undefined" && window.innerHeight > window.innerWidth ? 80 : 62, near: 0.05, far: 80, position: [start.x, EYE, start.z] }}
      dpr={dpr}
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
        <Environment files={ENV_FILE} background={false} environmentIntensity={0.38} />
      </Suspense>
      {/* a low fill: the spotlights, not the room, should light the exhibits */}
      <hemisphereLight args={["#f2efe8", "#1a1815", 0.34]} />
      <Suspense fallback={null}>
        <Rotunda plan={plan} onFloor={onFloor} />
        <Wings plan={plan} onFloor={onFloor} register={register} />
        <Bays plan={plan} nav={nav} isVisited={isVisited} onSelect={onSelect} register={register} />
      </Suspense>
      <Suspense fallback={null}>{children}</Suspense>
      <PerformanceMonitor flipflops={4} onDecline={() => setDpr(1)} onIncline={() => setDpr(MAX_DPR)} onFallback={() => setDpr(1)} />
      <Culler plan={plan} nav={nav} groups={groups} />
      <SpotPool plan={plan} nav={nav} />
      <Navigator nav={nav} debug={debug} />
      <InspectRig nav={nav} />
      <Reticle nav={nav} />
      <DevProbe nav={nav} />
      <Warmup />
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
