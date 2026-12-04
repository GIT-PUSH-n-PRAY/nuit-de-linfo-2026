// The whole museum in one canvas: the rotunda, the five theme wings, one bay per exhibit, real
// spotlights on the exhibits nearest the visitor, and the visitor (Navigator / InspectRig).
import { memo, Suspense, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactNode, type RefObject } from "react";
import { Canvas, useFrame, useThree, type ThreeEvent } from "@react-three/fiber";
import { Environment, PerformanceMonitor, useProgress } from "@react-three/drei";
import { Bloom, EffectComposer, N8AO, ToneMapping, Vignette } from "@react-three/postprocessing";
import { ToneMappingMode } from "postprocessing";
import * as THREE from "three";
import { THEMES, ROTUNDA } from "../../../design/themes";
import { bayPoints, EYE, isWalkable, type BayPlan, type EntrancePart, type MuseumPlan } from "../../../three/museumPlan";
import { bayCorners, boxCorners, entrancePortal, portalOf, seenThrough, throughPortal } from "../../../three/culling";
import { Entrance as EntranceImpl, NightSky } from "./Entrance";
import { Bay } from "./Bay";
import { InspectRig, Navigator, Reticle } from "./Navigator";
import { useNavSelect, type InspectMode, type Nav } from "./nav";
import { ENV_FILE, preloadMuseum } from "./preload";
import { texturesOf, upload, uploadSome } from "./gpu";
import { flagShadows, markCompiled, needsCompile, RICH } from "./quality";
import { DETAIL_LAYER, flagDetail, resetDetails, updateDetails } from "./detail";
import { frugalRenderer } from "../../../three/renderer";
import { StaticBatch } from "../../../three/StaticBatch";
import { shownMeshes } from "../../../three/batching";
import { Rotunda as RotundaImpl } from "./Rotunda";
import { criticalPending } from "./pending";

const Rotunda = memo(RotundaImpl);
const Entrance = memo(EntranceImpl);
import { Wing, type FloorHandlers } from "./Wing";

const SPOTS = 6;
/** the visitor must move this far (squared, in metres) before the spotlights are reassigned */
const MOVED_SQ = 0.15 * 0.15;
/** the nearest spotlights also cast shadows (vitrines, benches, the visitor's way) */
const SHADOWED = 3;

/** development: ?fx=ao,shadows,bloom keeps only those effects, to compare */
const FX = import.meta.env.DEV && typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("fx") : null;
/** the sharpest the canvas renders: the screen's own density, up to 1.5 */
const MAX_DPR = typeof window === "undefined" ? 1 : Math.min(Math.max(window.devicePixelRatio || 1, 1), 1.5);
const fx = (name: string) => RICH && (FX === null || FX.split(",").includes(name));

type Spot = { p: [number, number, number]; t: [number, number, number]; angle: number; distance: number; intensity: number };
const spot = (p: Spot["p"], t: Spot["t"], angle = 0.42, distance = 10, intensity = 70): Spot => ({ p, t, angle, distance, intensity });

/** At the entrance the pool lights the building instead: floodlights on the facade, then the hall's walls, desk and map. */
const ENTRANCE_SPOTS: Record<EntrancePart, Spot[]> = {
  outside: [
    spot([0, 0.3, 29], [0, 8.9, 25], 0.36, 16, 190),
    spot([-6.1, 0.3, 27.6], [-6.1, 6.5, 22.6], 0.42, 13, 130),
    spot([6.1, 0.3, 27.6], [6.1, 6.5, 22.6], 0.42, 13, 130),
    spot([-3.15, 0.3, 27.4], [-3.15, 5, 24.3], 0.32, 12, 90),
    spot([3.15, 0.3, 27.4], [3.15, 5, 24.3], 0.32, 12, 90),
    spot([0, 7.9, 23.8], [0, 0, 23.2], 0.6, 10, 60),
  ],
  foyer: [
    spot([0, 6.8, 20.2], [0, 0, 16.5], 0.6, 12, 90),
    spot([3.9, 6.8, 19.6], [4.3, 1, 17.4], 0.4, 10, 70),
    spot([-3.4, 6.8, 19.4], [-4.1, 1.7, 17], 0.36, 10, 70),
    spot([-1.2, 6.8, 16], [-3.4, 3.5, 14.8], 0.5, 10, 80),
    spot([1.2, 6.8, 16], [3.4, 3.5, 14.8], 0.5, 10, 80),
    spot([0, 6.8, 14.2], [0, 5, 11.4], 0.45, 10, 60),
  ],
};
const ENTRANCE_LIGHT = new THREE.Color("#f3f5fb");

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
  // one entry per bay, reused every frame (GreenSkill GS-3D-01: no allocation in the frame loop)
  const points = useMemo(() => plan.bays.map((b) => ({ b, p: bayPoints(b), d: 0 })), [plan]);
  const colors = useMemo(() => new Map(plan.bays.map((b) => [b, new THREE.Color(THEMES[b.room][b.era].light)])), [plan]);
  const last = useMemo(() => ({ pos: new THREE.Vector3(Infinity, 0, 0), here: NaN, points }), [points]);

  useFrame(() => {
    const zone = nav.get().zone;
    const here = zone.kind === "wing" ? zone.wing : zone.kind === "entrance" ? (zone.part === "foyer" ? -2 : -3) : -1;
    // GS-3D-02: the nearest bays only change when the visitor moves; standing still, the lights stay put
    if (here === last.here && camera.position.distanceToSquared(last.pos) < MOVED_SQ) return;
    last.here = here;
    last.pos.copy(camera.position);
    if (zone.kind === "entrance") {
      const spots = ENTRANCE_SPOTS[zone.part];
      lights.forEach((l, i) => {
        const s = spots[i];
        l.intensity = s ? s.intensity : 0;
        if (!s) return;
        l.position.set(...s.p);
        l.target.position.set(...s.t);
        l.angle = s.angle;
        l.distance = s.distance;
        l.color.copy(ENTRANCE_LIGHT);
      });
      return;
    }
    for (const x of points) x.d = x.p.target.distanceTo(camera.position) + (x.b.wing === here ? 0 : 6);
    // greenskill-ok GS-3D-02: gated: only while loading, when the visitor moves, or twice a second
    points.sort((a, b) => a.d - b.d);
    const near = points;
    lights.forEach((l, i) => {
      const s = i < SPOTS ? near[i] : undefined;
      if (!s) {
        l.intensity = 0;
        return;
      }
      l.position.copy(s.p.light);
      l.target.position.copy(s.p.target);
      l.angle = 0.42;
      l.distance = 10;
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

/** One bay, subscribed to its own state only: hovering an exhibit re-renders that bay, not twenty. */
const BaySlot = memo(function BaySlot({ bay, nav, faded, onHover, onSelect, register }: { bay: BayPlan; nav: Nav; faded: boolean; onHover: (id: string | null) => void; onSelect: (id: string, mode: InspectMode) => void; register: Register }) {
  const id = bay.exhibit.id;
  const active = useNavSelect(nav, (s) => id === (s.hover ?? s.focus));
  const inspecting = useNavSelect(nav, (s) => (s.inspect?.id === id ? s.inspect.mode : null));
  const ref = useCallback((g: THREE.Group | null) => register(`bay:${id}`, g), [register, id]);
  return (
    // shown or hidden every frame by Culler; while hidden its batch waits
    <StaticBatch ref={ref} name={`batch:bay:${id}`}>
      <Suspense fallback={null}>
        <Bay bay={bay} faded={faded} active={active} inspecting={inspecting} onHover={onHover} onSelect={onSelect} />
      </Suspense>
    </StaticBatch>
  );
});

const Bays = memo(function Bays({ plan, nav, isVisited, onSelect, register }: { plan: MuseumPlan; nav: Nav; isVisited: (id: string) => boolean; onSelect: (id: string, mode: InspectMode) => void; register: Register }) {
  const onHover = useCallback((id: string | null) => nav.set({ hover: id }), [nav]);
  return (
    <>
      {plan.bays.map((b) => (
        <BaySlot key={b.exhibit.id} bay={b} nav={nav} faded={!isVisited(b.exhibit.id)} onHover={onHover} onSelect={onSelect} register={register} />
      ))}
    </>
  );
});

const Wings = memo(function Wings({ plan, onFloor, register }: { plan: MuseumPlan; onFloor: FloorHandlers; register: Register }) {
  return (
    <>
      {plan.wings.map((w) => (
        <StaticBatch key={w.room} ref={(g) => register(`wing:${w.index}`, g)} name={`batch:wing:${w.index}`}>
          <Wing wing={w} onFloor={onFloor} />
        </StaticBatch>
      ))}
    </>
  );
});

/**
 * Draws only what can be seen. In a wing: that wing and its bays (the rotunda behind stays, it is
 * always in view through the doorway). In the rotunda: the wings whose doorway, or its reflection in
 * the mirror floor, is on screen, and in those, the bays that can be seen through the doorway from
 * the eye or from its reflection (see three/culling.ts). At the entrance: the same, seen through the
 * entrance's doorway first, then the wing's. The entrance and its sky are drawn only while the
 * entrance's doorway is on screen, or the visitor is in it. Nothing that would show is ever hidden.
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
        return { w, portal, mirrored, frame: boxCorners(portal.frame), mirror: boxCorners(mirrored), bays: w.bays.map((b) => ({ id: b.exhibit.id, corners: bayCorners(b) })) };
      }),
    [plan],
  );
  const door = useMemo(() => entrancePortal(), []);
  const tmp = useMemo(() => ({ frustum: new THREE.Frustum(), m: new THREE.Matrix4(), eye: new THREE.Vector3(), low: new THREE.Vector3() }), []);
  useFrame(() => {
    const zone = nav.get().zone;
    camera.updateMatrixWorld();
    tmp.frustum.setFromProjectionMatrix(tmp.m.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
    camera.getWorldPosition(tmp.eye);
    tmp.low.set(tmp.eye.x, -tmp.eye.y, tmp.eye.z);
    const outside = zone.kind === "entrance";
    // from the entrance, what lies beyond its doorway (null: everything, the eye is in it)
    const entEye = outside ? throughPortal(tmp.eye, door) : null;
    const entLow = outside ? throughPortal(tmp.low, door) : null;
    const entrance = outside || tmp.frustum.intersectsBox(door.frame);
    const ent = groups.get("entrance");
    if (ent) ent.visible = entrance;
    const sky = groups.get("sky");
    if (sky) sky.visible = entrance;
    for (const { w, portal, mirrored, frame, mirror, bays } of data) {
      let on: boolean;
      let eyePlanes: THREE.Plane[] | null = null;
      let lowPlanes: THREE.Plane[] | null = null;
      if (zone.kind === "rotunda" || outside) {
        on = tmp.frustum.intersectsBox(portal.frame) || tmp.frustum.intersectsBox(mirrored);
        if (on && outside) on = seenThrough(entEye, frame) || seenThrough(entLow, mirror);
        if (on) {
          eyePlanes = throughPortal(tmp.eye, portal);
          lowPlanes = eyePlanes && throughPortal(tmp.low, portal);
        }
      } else on = zone.kind === "wing" && zone.wing === w.index;
      const wing = groups.get(`wing:${w.index}`);
      if (wing) wing.visible = on;
      for (const b of bays) {
        const g = groups.get(`bay:${b.id}`);
        if (g) g.visible = on && ((seenThrough(eyePlanes, b.corners) && seenThrough(entEye, b.corners)) || (seenThrough(lowPlanes, b.corners) && seenThrough(entLow, b.corners)));
      }
    }
  });
  return null;
}

/** textures uploaded to the GPU per frame while warming up: small enough never to drop a frame */
const UPLOADS_PER_FRAME = 2;

/** how long the scene must stop growing (models arriving) before the rest is prepared */
const SETTLE_S = 1.5;

/** once nothing loads any more, the scene is checked for new meshes every this many frames */
const IDLE_WALK_EVERY = 30;

/** materials (re)compiled ahead of their first sight per walk, at most */
const LATE_PER_WALK = 8;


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
  // The mirror floors draw the scene into a linear render target, which takes shader variants of
  // their own, and they run only where they are seen: from the forecourt none does, so without this
  // the rotunda's mirror compiled about twenty programs on the visitor's first step into it.
  const mirror = useMemo(() => ({ target: new THREE.WebGLRenderTarget(1, 1), camera: new THREE.PerspectiveCamera() }), []);
  useEffect(() => () => mirror.target.dispose(), [mirror]);
  const s = useRef({ meshes: 0, changedAt: 0, warmedMeshes: 0, todo: [] as THREE.Object3D[], loaded: -1, frame: 0, late: [] as THREE.Mesh[] });
  useFrame(({ clock }) => {
    const st = s.current;
    // GS-3D-02: walking the whole scene every frame cost ~5 % of the CPU once the museum was
    // ready. New meshes arrive with loaded files (models, fonts), so the walk runs every frame
    // while files arrive and for a while after, then only twice a second as a safety net.
    const progress = useProgress.getState();
    const busy = progress.active || progress.loaded !== st.loaded || st.todo.length > 0 || clock.elapsedTime - st.changedAt < SETTLE_S * 3;
    st.loaded = progress.loaded;
    if (busy || ++st.frame % IDLE_WALK_EVERY === 0) {
      let meshes = 0;
      const late = st.late;
      late.length = 0;
      // greenskill-ok GS-3D-02: gated: only while loading, when the visitor moves, or twice a second
      scene.traverse((o) => {
        const mesh = o as THREE.Mesh;
        if (!mesh.isMesh) return;
        meshes++;
        flagShadows(o);
        flagDetail(o);
        // a material changed after its room was prepared (a model's glass made translucent, a map
        // arriving late) would compile on its first sight, in front of the visitor: compile it now
        if (!busy && late.length < LATE_PER_WALK && !mesh.userData.batched && !Array.isArray(mesh.material) && needsCompile(gl, mesh.material)) late.push(mesh);
      });
      for (const m of late) {
        const was = m.visible;
        m.visible = true;
        gl.compileAsync(m, camera, scene).catch(() => {});
        markCompiled(m);
        m.visible = was;
      }
      if (meshes !== st.meshes) {
        st.meshes = meshes;
        st.changedAt = clock.elapsedTime;
      }
    }
    if (st.meshes > st.warmedMeshes && clock.elapsedTime - st.changedAt > SETTLE_S) {
      st.warmedMeshes = st.meshes;
      // greenskill-ok GS-3D-01: once per settled change of the scene, not per frame
      st.todo = [...scene.children];
    }
    const next = st.todo.shift();
    if (next) {
      const hidden: THREE.Object3D[] = [];
      // greenskill-ok GS-3D-02: gated: only while loading, when the visitor moves, or twice a second
      next.traverse((o) => {
        if (!o.visible) {
          hidden.push(o);
          o.visible = true;
        }
      });
      // compile() runs synchronously inside compileAsync, before the objects are hidden again
      gl.compileAsync(next, camera, scene).catch(() => {});
      // ...and once more as a mirror sees it: a linear target, without the details' layer
      mirror.camera.copy(camera as THREE.PerspectiveCamera);
      mirror.camera.layers.set(0);
      const was = gl.getRenderTarget();
      try {
        gl.setRenderTarget(mirror.target);
        gl.compileAsync(next, mirror.camera, scene).catch(() => {});
      } catch {
        // best effort: a context that cannot bind the target (tests) compiles these on first sight
      } finally {
        gl.setRenderTarget(was);
      }
      markCompiled(next);
      for (const o of hidden) o.visible = false;
      for (const t of texturesOf(next)) void upload(gl, t);
    }
    uploadSome(gl, UPLOADS_PER_FRAME);
  });
  return null;
}

/** the rotunda must look the same for this long (models in, rooms compiled) before it is shown */
const READY_STILL_S = 1.2;
/** shown anyway after this long (a file that never arrives), never earlier: no half-built room */
const READY_MAX_S = 45;

/**
 * Tells the page how loading goes, and when the rotunda is ready to be seen: its drawn meshes
 * (revealed by Prepared once compiled, models included) unchanged for a moment. Until then the page
 * keeps its loading screen over the canvas, instead of a black canvas filling in piece by piece.
 */
function LoadSignal({ onLoad }: { onLoad: NonNullable<GallerySceneProps["onLoad"]> }) {
  const scene = useThree((s) => s.scene);
  const st = useRef({ since: 0, count: -1, still: 0, percent: -1, done: false, rotunda: null as THREE.Object3D | null });
  useFrame((state, delta) => {
    const s = st.current;
    if (s.done) return;
    s.since += delta;
    if (s.since < 0.2) return;
    const dt = s.since;
    s.since = 0;
    const p = useProgress.getState();
    const percent = Math.round(p.total ? (p.loaded / p.total) * 100 : 0);
    // greenskill-ok GS-3D-02: gated: only while loading, when the visitor moves, or twice a second
    s.rotunda ??= scene.getObjectByName("batch:rotunda") ?? null;
    const n = s.rotunda ? shownMeshes(s.rotunda) : 0;
    // the rotunda only: the wings keep loading behind their doorways, revealed once compiled
    s.still = n === s.count && n > 0 && criticalPending() === 0 ? s.still + dt : 0;
    s.count = n;
    const ready = s.still >= READY_STILL_S || state.clock.elapsedTime > READY_MAX_S;
    if (ready) s.done = true;
    if (ready || percent !== s.percent) {
      s.percent = percent;
      onLoad({ percent, ready });
    }
  });
  return null;
}

/** seconds between two checks of the details (far texts, faded overlays) */
const DETAILS_EVERY = 0.2;

/** Texts out of reading range and overlays faded to nothing are not drawn (see detail.ts). */
function Details() {
  const camera = useThree((s) => s.camera);
  const since = useRef(DETAILS_EVERY);
  const eye = useMemo(() => new THREE.Vector3(), []);
  useEffect(() => resetDetails, []);
  useFrame((_, delta) => {
    since.current += delta;
    if (since.current < DETAILS_EVERY) return;
    since.current = 0;
    updateDetails(camera.getWorldPosition(eye));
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
  /** loading progress (0–100) and, once, `ready`: the rotunda is drawn and its files are in */
  onLoad?: (state: { percent: number; ready: boolean }) => void;
}

export default memo(function GalleryScene({ nav, isVisited, onSelect, debug, children, onLoad }: GallerySceneProps) {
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
  // full quality, lowered a rung at a time only while the device cannot keep up (and raised again
  // when it can): 2 = everything, 1 = 1 pixel per CSS pixel, 0 = also no ambient occlusion or MSAA
  const [level, setLevel] = useState(2);
  const dpr = level === 2 ? MAX_DPR : 1;

  return (
    <Canvas
      // a portrait phone sees the same width of wall as a laptop, not a slit
      camera={{ fov: typeof window !== "undefined" && window.innerHeight > window.innerWidth ? 80 : 62, near: 0.05, far: 80, position: [start.x, EYE, start.z] }}
      dpr={dpr}
      gl={{ antialias: !RICH, toneMapping: THREE.NeutralToneMapping, toneMappingExposure: 0.95 }}
      shadows={RICH ? { enabled: true, type: THREE.PCFShadowMap } : false}
      aria-hidden="true"
      onCreated={(state) => {
        frugalRenderer(state);
        // the visitor sees the details layer, the mirror's camera does not (see detail.ts)
        state.camera.layers.enable(DETAIL_LAYER);
        state.raycaster.layers.enable(DETAIL_LAYER);
      }}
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
        <StaticBatch name="batch:rotunda">
          <Rotunda plan={plan} onFloor={onFloor} />
        </StaticBatch>
        <StaticBatch ref={(g) => register("entrance", g)} name="batch:entrance">
          <Entrance plan={plan} onFloor={onFloor} />
        </StaticBatch>
        <group ref={(g) => register("sky", g)}>
          <NightSky />
        </group>
        <Wings plan={plan} onFloor={onFloor} register={register} />
        <Bays plan={plan} nav={nav} isVisited={isVisited} onSelect={onSelect} register={register} />
      </Suspense>
      <Suspense fallback={null}>{children}</Suspense>
      <PerformanceMonitor
        flipflops={4}
        onDecline={() => setLevel((l) => Math.max(0, l - 1))}
        onIncline={() => setLevel((l) => Math.min(2, l + 1))}
        onFallback={() => setLevel(1)}
      />
      <Culler plan={plan} nav={nav} groups={groups} />
      <SpotPool plan={plan} nav={nav} />
      <Navigator nav={nav} debug={debug} />
      <InspectRig nav={nav} />
      <Reticle nav={nav} />
      <DevProbe nav={nav} />
      <Warmup />
      <Details />
      {onLoad && <LoadSignal onLoad={onLoad} />}
      {RICH && (
        <EffectComposer multisampling={level > 0 ? 4 : 0}>
          {/* contact shadows in every corner, under every case: what gives the rooms their depth */}
          {fx("ao") && level > 0 ? <N8AO aoRadius={1.1} distanceFalloff={0.8} intensity={2.4} quality="medium" halfRes /> : <></>}
          {/* only what is brighter than white glows: the lines of light, the fixtures, the timeline */}
          {fx("bloom") ? <Bloom mipmapBlur luminanceThreshold={1} luminanceSmoothing={0.15} intensity={0.55} /> : <></>}
          <ToneMapping mode={ToneMappingMode.NEUTRAL} />
          <Vignette offset={0.28} darkness={0.42} />
        </EffectComposer>
      )}
    </Canvas>
  );
});
