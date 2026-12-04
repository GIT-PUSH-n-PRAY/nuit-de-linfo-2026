// The museum's canvas content (GalleryScene), rendered by the three.js test renderer (no GPU): the pool
// of spotlights that follows the visitor, the culling of rooms out of sight, the warm-up that compiles
// rooms before the visitor walks in, the floor's pointer handlers and the quality fallback.
// The <Canvas> itself is replaced by its children (the test renderer has its own); what each room
// contains, the visitor's rig and the post-processing are stubbed.
import type { RootState, ThreeEvent } from "@react-three/fiber";
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act, type ReactNode } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exhibits } from "../../../lib/exhibits";
import { rooms } from "../../../lib/rooms";
import { ENTRANCE, ENTRANCE_SPAWN, fromWing, museumPlan, ROTUNDA_POSE, wingEntrance } from "../../../three/museumPlan";
import type { FloorHandlers } from "./Wing";
import GalleryScene from "./GalleryScene";
import { createNav, type Nav } from "./nav";
import { upload, uploadSome } from "./gpu";
import { preloadMuseum } from "./preload";

const hold = vi.hoisted(() => ({
  state: null as RootState | null,
  canvas: {} as { dpr?: number; camera?: { position: number[] }; onPointerMissed?: () => void },
  monitor: {} as { onDecline?: () => void; onIncline?: () => void; onFallback?: () => void },
  floor: null as FloorHandlers | null,
  bays: new Map<string, { active: boolean; faded: boolean; inspecting: string | null; onHover: (id: string | null) => void }>(),
  progress: { active: false, loaded: 0, total: 0 },
}));

vi.mock("@react-three/fiber", async (importOriginal) => {
  const fiber = await importOriginal<typeof import("@react-three/fiber")>();
  const { useLayoutEffect } = await import("react");
  return {
    ...fiber,
    Canvas: function FakeCanvas(props: { children?: ReactNode; onCreated?: (s: RootState) => void } & typeof hold.canvas) {
      const state = fiber.useThree();
      useLayoutEffect(() => {
        hold.state = state;
        hold.canvas = props;
        props.onCreated?.(state);
      });
      return <>{props.children}</>;
    },
  };
});
vi.mock("@react-three/drei", async () => {
  const { useLayoutEffect } = await import("react");
  return {
    Environment: () => null,
    PerformanceMonitor: function FakeMonitor(props: typeof hold.monitor) {
      useLayoutEffect(() => void (hold.monitor = props));
      return null;
    },
    useProgress: { getState: () => hold.progress },
  };
});
vi.mock("@react-three/postprocessing", () => ({ EffectComposer: () => null, N8AO: () => null, Bloom: () => null, ToneMapping: () => null, Vignette: () => null }));
vi.mock("./Bay", async () => {
  const { useLayoutEffect } = await import("react");
  return {
    Bay: function FakeBay(props: { bay: { exhibit: { id: string } } } & Parameters<typeof hold.bays.set>[1]) {
      useLayoutEffect(() => void hold.bays.set(props.bay.exhibit.id, props));
      return <mesh name={props.bay.exhibit.id} />;
    },
  };
});
vi.mock("./Wing", () => ({ Wing: () => <mesh /> }));
vi.mock("./Rotunda", async () => {
  const { useLayoutEffect } = await import("react");
  return {
    Rotunda: function FakeRotunda({ onFloor }: { onFloor: FloorHandlers }) {
      useLayoutEffect(() => void (hold.floor = onFloor));
      return null;
    },
  };
});
vi.mock("./Entrance", () => ({ Entrance: () => <mesh name="entrance" />, NightSky: () => <mesh name="sky" /> }));
vi.mock("./Navigator", () => ({ Navigator: () => null, InspectRig: () => null, Reticle: () => null }));
vi.mock("./preload", () => ({ ENV_FILE: "/env.hdr", preloadMuseum: vi.fn() }));
vi.mock("./gpu", () => ({ texturesOf: () => [new THREE.Texture()], upload: vi.fn(async () => {}), uploadSome: vi.fn() }));

const PLAN = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;
let view: View | null = null;

beforeEach(() => {
  hold.bays.clear();
  hold.progress = { active: false, loaded: 0, total: 0 };
});
afterEach(async () => {
  await view?.unmount();
  view = null;
  document.body.style.cursor = "";
  delete (window as { __museum?: unknown }).__museum;
});

async function renderGallery(start = ROTUNDA_POSE, onLoad?: (s: { percent: number; ready: boolean }) => void) {
  const nav: Nav = createNav(PLAN, start);
  const onSelect = vi.fn();
  view = await ReactThreeTestRenderer.create(<GalleryScene nav={nav} isVisited={(id) => id === PLAN.bays[0]!.exhibit.id} onSelect={onSelect} onLoad={onLoad} />);
  await act(() => new Promise((r) => setTimeout(r, 0)));
  const state = hold.state!;
  const lights = state.scene.children.filter((o): o is THREE.SpotLight => o instanceof THREE.SpotLight);
  const named = (name: string) => state.scene.getObjectByName(name)!;
  const frames = (n = 1) => act(() => view!.advanceFrames(n, 1 / 60));
  return { nav, onSelect, state, lights, named, frames };
}

/** a pointer event on the floor at (x, z) */
const floorEvent = (x: number, z: number, extra: object = {}) =>
  ({ stopPropagation: vi.fn(), point: new THREE.Vector3(x, 0, z), buttons: 0, delta: 0, ...extra }) as unknown as ThreeEvent<PointerEvent> & ThreeEvent<MouseEvent>;

describe("GalleryScene", () => {
  it("reports the loading, and says the rotunda is ready once it has stayed the same for a moment", async () => {
    const onLoad = vi.fn();
    const { state, frames } = await renderGallery(ROTUNDA_POSE, onLoad);
    hold.progress = { active: true, loaded: 1, total: 4 };
    await frames(15);
    expect(onLoad).toHaveBeenLastCalledWith({ percent: 25, ready: false });
    // the rotunda's batch (its content is stubbed): two meshes shown
    const rotunda = state.scene.getObjectByName("batch:rotunda")!;
    rotunda.add(new THREE.Mesh(), new THREE.Mesh());
    hold.progress = { active: false, loaded: 4, total: 4 };
    await frames(20);
    expect(onLoad).toHaveBeenLastCalledWith({ percent: 100, ready: false }); // not yet still for long enough
    rotunda.add(new THREE.Mesh()); // a model arrives: the wait starts again
    await frames(60);
    expect(onLoad).toHaveBeenLastCalledWith({ percent: 100, ready: false });
    await frames(60);
    expect(onLoad).toHaveBeenLastCalledWith({ percent: 100, ready: true });
    const calls = onLoad.mock.calls.length;
    await frames(30);
    expect(onLoad).toHaveBeenCalledTimes(calls); // done: no more reports
  });


  it("starts preloading the museum, places the camera at the visitor and shows every bay", async () => {
    const { nav } = await renderGallery();
    expect(preloadMuseum).toHaveBeenCalled();
    expect(hold.canvas.camera!.position).toEqual([nav.pose.x, expect.any(Number), nav.pose.z]);
    expect(hold.bays.size).toBe(PLAN.bays.length);
    const first = PLAN.bays[0]!.exhibit.id;
    expect(hold.bays.get(first)!.faded).toBe(false); // visited
    expect(hold.bays.get(PLAN.bays[1]!.exhibit.id)!.faded).toBe(true);
    expect((window as { __museum?: { nav: Nav } }).__museum?.nav).toBe(nav); // development probe
  });

  it("lights the bay under the pointer, or the one the visitor walked up to", async () => {
    const { nav } = await renderGallery();
    const [a, b] = PLAN.bays.map((x) => x.exhibit.id);
    act(() => nav.set({ focus: a }));
    expect(hold.bays.get(a!)!.active).toBe(true);
    act(() => hold.bays.get(b!)!.onHover(b!));
    expect(nav.get().hover).toBe(b);
    expect(hold.bays.get(b!)!.active).toBe(true);
    expect(hold.bays.get(a!)!.active).toBe(false);
    act(() => nav.inspect(b!, "image"));
    expect(hold.bays.get(b!)!.inspecting).toBe("image");
  });

  it("moves six spotlights onto the bays nearest the visitor, and only when they move", async () => {
    const { state, lights, frames } = await renderGallery();
    expect(lights).toHaveLength(6);
    expect(lights.filter((l) => l.castShadow)).toHaveLength(3); // only the nearest cast shadows
    await frames();
    expect(lights.every((l) => l.intensity === 70)).toBe(true);
    const before = lights.map((l) => l.position.clone());

    state.camera.position.x += 0.05; // a small step: the lights stay
    await frames();
    expect(lights.map((l) => l.position)).toEqual(before);

    const far = wingEntrance(PLAN.wings[0]!);
    state.camera.position.set(far.x, 1.6, far.z);
    await frames();
    expect(lights.map((l) => l.position)).not.toEqual(before);
    const nearest = lights[0]!.target.position.distanceTo(state.camera.position);
    for (const l of lights) expect(l.target.position.distanceTo(state.camera.position)).toBeGreaterThanOrEqual(nearest - 1e-6);
  });

  it("removes its spotlights' targets from the scene when it leaves", async () => {
    const { state, lights } = await renderGallery();
    const targets = lights.map((l) => l.target);
    expect(targets.every((t) => t.parent === state.scene)).toBe(true);
    await view!.unmount();
    view = null;
    expect(targets.some((t) => t.parent === state.scene)).toBe(false);
  });

  it("draws only the wing the visitor stands in, with its bays", async () => {
    const { nav, named, frames } = await renderGallery();
    const wing = PLAN.wings[1]!;
    const e = wingEntrance(wing);
    act(() => nav.teleport({ ...e, x: e.x, z: e.z }));
    expect(nav.get().zone).toMatchObject({ kind: "wing", wing: 1 });
    await frames();
    const mine = PLAN.bays.find((b) => b.wing === 1)!;
    const other = PLAN.bays.find((b) => b.wing !== 1)!;
    expect(named(other.exhibit.id).parent!.visible).toBe(false);
    expect(named(mine.exhibit.id).parent!.visible).toBe(true);
  });

  it("from the rotunda, draws the wings whose doorway is in view and hides the others", async () => {
    const { state, named, frames } = await renderGallery();
    state.camera.position.set(0, 1.6, 0);
    state.camera.lookAt(0, 1.6, -10);
    await frames();
    const shown = PLAN.bays.filter((b) => named(b.exhibit.id).parent!.visible);
    expect(shown.length).toBeGreaterThan(0);
    expect(shown.length).toBeLessThan(PLAN.bays.length);
  });

  it("opens on the forecourt: the entrance and its night sky drawn, the facade floodlit, only what shows through its doorways", async () => {
    const { nav, state, lights, named, frames } = await renderGallery(ENTRANCE_SPAWN);
    expect(nav.get().zone).toEqual({ kind: "entrance", part: "outside" });
    state.camera.position.set(ENTRANCE_SPAWN.x, 1.65, ENTRANCE_SPAWN.z);
    state.camera.lookAt(0, 1.65, 0);
    await frames();
    expect(named("entrance").parent!.visible).toBe(true);
    expect(named("sky").parent!.visible).toBe(true);
    // the pool lights the building, from the forecourt
    expect(lights.every((l) => l.intensity > 0 && l.position.z > ENTRANCE.facadeZ)).toBe(true);
    // straight through both doorways: Climat & Énergie shows, the two wings flanking the entrance do not
    const wings = new Set(PLAN.bays.filter((b) => named(b.exhibit.id).parent!.visible).map((b) => b.wing));
    expect(wings.has(0)).toBe(true);
    expect(wings.has(2) || wings.has(3)).toBe(false);
  });

  it("hides the entrance and its sky from a wing that does not look back at its doorway", async () => {
    const { nav, state, named, frames } = await renderGallery();
    const e = wingEntrance(PLAN.wings[1]!);
    act(() => nav.teleport(e));
    const ahead = fromWing(PLAN.wings[1]!, 0, -20, 1.65);
    state.camera.position.set(e.x, 1.65, e.z);
    state.camera.lookAt(ahead);
    await frames();
    expect(named("entrance").parent!.visible).toBe(false);
    expect(named("sky").parent!.visible).toBe(false);
  });

  it("shows the walking reticle on walkable floor, and walks there on a click", async () => {
    const { nav } = await renderGallery();
    const floor = hold.floor!;
    const goTo = vi.spyOn(nav, "goTo");

    act(() => floor.onPointerMove(floorEvent(0, 4)));
    expect(nav.reticle.visible).toBe(true);
    expect(document.body.style.cursor).toBe("pointer");
    act(() => floor.onPointerMove(floorEvent(0, 4, { buttons: 1 }))); // dragging to look around
    expect(nav.reticle.visible).toBe(false);
    act(() => floor.onPointerMove(floorEvent(500, 500))); // outside the museum
    expect(nav.reticle.visible).toBe(false);
    expect(document.body.style.cursor).toBe("");

    act(() => floor.onPointerMove(floorEvent(0, 4)));
    act(() => floor.onPointerOut());
    expect(nav.reticle.visible).toBe(false);

    act(() => floor.onClick(floorEvent(0, 4, { delta: 20 }))); // the end of a drag
    expect(goTo).not.toHaveBeenCalled();
    act(() => nav.set({ focus: PLAN.bays[0]!.exhibit.id }));
    act(() => floor.onClick(floorEvent(0, 4)));
    expect(goTo).toHaveBeenCalledWith(0, 4);
    expect(nav.get().focus).toBeNull();

    goTo.mockClear();
    act(() => nav.inspect(PLAN.bays[0]!.exhibit.id, "model"));
    goTo.mockClear();
    act(() => floor.onClick(floorEvent(0, 4))); // looking at an exhibit: the floor does not walk
    expect(goTo).not.toHaveBeenCalled();

    act(() => floor.onPointerMove(floorEvent(0, 4)));
    act(() => hold.canvas.onPointerMissed!());
    expect(nav.reticle.visible).toBe(false);
  });

  it("lowers the rendering a rung at a time while the device cannot keep up, and raises it again", async () => {
    await renderGallery();
    const full = hold.canvas.dpr;
    expect(full).toBeGreaterThanOrEqual(1);
    act(() => hold.monitor.onDecline!());
    expect(hold.canvas.dpr).toBe(1);
    act(() => hold.monitor.onDecline!());
    act(() => hold.monitor.onDecline!()); // never below the lowest rung
    act(() => hold.monitor.onIncline!());
    act(() => hold.monitor.onIncline!());
    act(() => hold.monitor.onIncline!());
    expect(hold.canvas.dpr).toBe(full);
    act(() => hold.monitor.onFallback!());
    expect(hold.canvas.dpr).toBe(1);
  });

  it("compiles every room, hidden parts included, once loading has settled, and uploads its textures", async () => {
    const { state, frames } = await renderGallery();
    const compiled: { root: THREE.Object3D; allVisible: boolean }[] = [];
    state.gl.compileAsync = vi.fn((root: THREE.Object3D) => {
      let allVisible = true;
      root.traverse((o) => void (allVisible &&= o.visible));
      compiled.push({ root, allVisible });
      return Promise.resolve(root);
    }) as unknown as typeof state.gl.compileAsync;
    const { camera } = state;
    camera.position.set(0, 1.6, 0); // in the rotunda, looking at one doorway: some bays are hidden
    camera.lookAt(0, 1.6, -10);

    hold.progress = { active: true, loaded: 3, total: 0 }; // still loading
    state.clock.elapsedTime = 5;
    await frames(3);
    expect(compiled).toHaveLength(0);

    hold.progress = { active: false, loaded: 3, total: 0 };
    state.clock.elapsedTime = 10; // nothing new for longer than the settle time
    await frames(state.scene.children.length + 2);
    expect(compiled.map((c) => c.root)).toEqual(expect.arrayContaining(state.scene.children));
    expect(compiled.every((c) => c.allVisible)).toBe(true);
    let hidden = 0;
    state.scene.traverse((o) => void (hidden += o.visible ? 0 : 1));
    expect(hidden).toBeGreaterThan(0); // hidden again after compiling
    expect(upload).toHaveBeenCalled();
    expect(uploadSome).toHaveBeenCalledWith(state.gl, 2);

    const count = compiled.length;
    state.clock.elapsedTime = 20;
    await frames(40); // settled: nothing new to compile
    expect(compiled).toHaveLength(count);
  });

  it("compiles again when new objects arrive later", async () => {
    const { state, frames } = await renderGallery();
    const compile = vi.fn(async (root: THREE.Object3D) => root);
    state.gl.compileAsync = compile as unknown as typeof state.gl.compileAsync;
    state.clock.elapsedTime = 10;
    await frames(state.scene.children.length + 2);
    compile.mockClear();

    state.scene.add(new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial())); // a model arrives
    state.clock.elapsedTime = 30;
    await frames(31); // spotted by the idle walk (every 30 frames)
    state.clock.elapsedTime = 40;
    await frames(state.scene.children.length + 2);
    expect(compile).toHaveBeenCalled();
  });
});
