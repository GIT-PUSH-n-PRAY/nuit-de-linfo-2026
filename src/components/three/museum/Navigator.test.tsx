// The visitor's body and eyes (Navigator), the inspection camera (InspectRig) and the floor reticle,
// rendered by the three.js test renderer (no GPU) over the real museum plan and the real Nav: held
// keys walk and turn, a route is walked through the doorways, the eyes follow the body, the air
// changes with the room, an exhibit is flown to and handed to orbit controls (keyboard included),
// leaving it gives the camera back to the walk. Drei's OrbitControls is stubbed.
import { useStore } from "@react-three/fiber";
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act, useLayoutEffect } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ROTUNDA, THEMES } from "../../../design/themes";
import { exhibits } from "../../../lib/exhibits";
import { rooms } from "../../../lib/rooms";
import { media } from "../../../test/setup";
import { EYE, isWalkable, museumPlan, zoneAt } from "../../../three/museumPlan";
import { createNav, forward, type Nav } from "./nav";
import { InspectRig, Navigator, Reticle } from "./Navigator";

const orbit = vi.hoisted(() => ({ props: null as Record<string, unknown> | null }));
vi.mock("@react-three/drei", () => ({
  OrbitControls: (props: Record<string, unknown>) => {
    orbit.props = props;
    return null;
  },
}));

const PLAN = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;
let view: View | null = null;

/** stand-in orbit controls, put in the canvas state as drei's makeDefault would */
function fakeControls() {
  let azimuth = 0;
  let polar = Math.PI / 2;
  return {
    target: new THREE.Vector3(),
    dollyIn: vi.fn(),
    dollyOut: vi.fn(),
    update: vi.fn(),
    getAzimuthalAngle: () => azimuth,
    setAzimuthalAngle: vi.fn((a: number) => void (azimuth = a)),
    getPolarAngle: () => polar,
    setPolarAngle: vi.fn((a: number) => void (polar = a)),
  };
}
type Controls = ReturnType<typeof fakeControls>;

/** gives the scene a fog and a background colour, and (optionally) default controls */
function Stage({ controls }: { controls?: Controls }) {
  const store = useStore();
  useLayoutEffect(() => {
    const s = store.getState();
    s.scene.fog = new THREE.FogExp2(0x000000, 0.02);
    s.scene.background = new THREE.Color(0x000000);
    if (controls) store.setState({ controls: controls as never });
  }, [store, controls]);
  return null;
}

beforeEach(() => {
  media.matches = false;
  orbit.props = null;
});
afterEach(async () => {
  await view?.unmount();
  view = null;
});

let camera: THREE.Camera;
let canvas: HTMLElement;
let theScene: THREE.Scene;
/** the canvas state's camera and element, for the assertions */
function Eyes() {
  const store = useStore();
  useLayoutEffect(() => {
    camera = store.getState().camera;
    canvas = store.getState().gl.domElement;
    theScene = store.getState().scene;
  }, [store]);
  return null;
}

async function renderWithEyes(opts: { controls?: Controls; debug?: boolean } = {}) {
  const nav: Nav = createNav(PLAN);
  const debug = { current: opts.debug ? document.createElement("div") : null };
  view = await ReactThreeTestRenderer.create(
    <>
      <Stage controls={opts.controls} />
      <Eyes />
      <Navigator nav={nav} debug={debug} />
      <InspectRig nav={nav} />
      <Reticle nav={nav} />
    </>,
  );
  const frames = (n: number) => act(async () => void (await view!.advanceFrames(n, 0.05)));
  const until = async (cond: () => boolean, max = 2000) => {
    for (let i = 0; i < max && !cond(); i += 20) await frames(20);
    return cond();
  };
  const scene = () => theScene;
  return { nav, debug, frames, until, scene };
}

describe("the visitor's walk", () => {
  it("stands the eyes at eye height, where the body is", async () => {
    const { nav, frames } = await renderWithEyes();
    await frames(2);
    expect(camera.position.y).toBe(EYE);
    expect(camera.position.x).toBeCloseTo(nav.pose.x);
    expect(camera.rotation.order).toBe("YXZ");
  });

  it("walks forward while the key is held, faster with shift, and turns with the arrows", async () => {
    const { nav, frames } = await renderWithEyes();
    const from = { ...nav.target };
    const f = forward(from.yaw);
    nav.keys.add("forward");
    await frames(10);
    const walked = Math.hypot(nav.target.x - from.x, nav.target.z - from.z);
    expect(walked).toBeGreaterThan(0.5);
    expect((nav.target.x - from.x) * f.x + (nav.target.z - from.z) * f.z).toBeGreaterThan(0); // forwards
    nav.keys.add("fast");
    const at = { ...nav.target };
    await frames(10);
    expect(Math.hypot(nav.target.x - at.x, nav.target.z - at.z)).toBeGreaterThan(walked * 1.4);
    nav.keys.clear();

    nav.keys.add("left");
    const yaw = nav.target.yaw;
    await frames(10);
    expect(nav.target.yaw).toBeGreaterThan(yaw);
    nav.keys.clear();
    nav.keys.add("strafeR");
    nav.keys.add("back");
    await frames(5);
    nav.keys.clear();
  });

  it("drops a walk in progress and the focus when the visitor takes the keys", async () => {
    const { nav, frames } = await renderWithEyes();
    act(() => nav.approach(PLAN.bays[0]!.exhibit.id));
    expect(nav.path.length).toBeGreaterThan(0);
    nav.keys.add("back");
    await frames(1);
    expect(nav.path).toHaveLength(0);
    expect(nav.get().focus).toBeNull();
  });

  it("walks into a wall and along it, never through it", async () => {
    const { nav, frames } = await renderWithEyes();
    nav.keys.add("forward");
    nav.keys.add("strafeL");
    for (let i = 0; i < 20; i++) {
      await frames(20); // into whatever is ahead, then sliding along it
      expect(isWalkable(PLAN, nav.target.x, nav.target.z)).toBe(true);
    }
  });

  it("walks a route through the doorways, then turns to what it came to see", async () => {
    const { nav, frames, until } = await renderWithEyes();
    act(() => nav.goHome());
    expect(nav.path.length).toBeGreaterThan(0);
    const arrival = nav.arrival!;
    expect(await until(() => nav.path.length === 0 && nav.arrival === null)).toBe(true);
    expect(nav.target.pitch).toBe(arrival.pitch);
    await frames(40);
    expect(nav.get().zone).toEqual({ kind: "rotunda" });
    expect(camera.position.x).toBeCloseTo(nav.target.x, 1);
  });

  it("is there at once with reduced motion", async () => {
    media.matches = true;
    const { nav, frames } = await renderWithEyes();
    act(() => nav.goHome());
    const last = nav.path[nav.path.length - 1]!;
    await frames(1);
    expect(nav.target.x).toBeCloseTo(last.x);
    expect(camera.position.x).toBeCloseTo(last.x);
  });

  it("takes on the air of the room it is in: night outside, the rotunda's, then the wing's era", async () => {
    const { nav, frames, until, scene } = await renderWithEyes();
    await frames(80);
    const fog = () => (scene()!.fog as THREE.FogExp2).color.getHexString();
    expect(fog()).toBe(new THREE.Color("#141c2c").getHexString()); // the forecourt, at night
    expect((scene()!.background as THREE.Color).getHexString()).toBe(fog());

    act(() => nav.goHome());
    await until(() => nav.path.length === 0);
    await frames(120);
    expect(fog()).toBe(new THREE.Color(ROTUNDA.fog).getHexString());

    act(() => nav.goWing(0));
    await until(() => nav.path.length === 0);
    await frames(120);
    const zone = zoneAt(PLAN, nav.pose.x, nav.pose.z);
    expect(zone.kind).toBe("wing");
    if (zone.kind === "wing") expect(fog()).toBe(new THREE.Color(THEMES[PLAN.wings[0]!.room][zone.era].fog).getHexString());
  });

  it("writes where it stands on the debug element", async () => {
    const { nav, debug, frames } = await renderWithEyes({ debug: true });
    await frames(7);
    expect(debug.current!.dataset.x).toBe(nav.pose.x.toFixed(2));
    expect(debug.current!.dataset.yaw).toBeDefined();
  });

  it("shows the reticle where a click would take the visitor, not while inspecting", async () => {
    const { nav, frames, scene } = await renderWithEyes();
    const ring = () => scene()!.children.find((o) => o instanceof THREE.Group && o.children.some((c) => (c as THREE.Mesh).geometry instanceof THREE.RingGeometry))!;
    await frames(1);
    expect(ring().visible).toBe(false);
    nav.reticle.visible = true;
    nav.reticle.point.set(3, 0, 4);
    await frames(1);
    expect(ring().visible).toBe(true);
    expect(ring().position.x).toBe(3);
    act(() => nav.inspect(PLAN.bays[0]!.exhibit.id, "model"));
    await frames(1);
    expect(ring().visible).toBe(false);
  });
});

describe("inspecting an exhibit", () => {
  const bay = () => PLAN.bays.find((b) => b.exhibit.model3d) ?? PLAN.bays[0]!;

  it("hands the camera to the rig: the walk stops moving it", async () => {
    const { nav, frames } = await renderWithEyes();
    await frames(2);
    act(() => nav.inspect(bay().exhibit.id, "model"));
    nav.keys.add("forward");
    const t = { ...nav.target };
    await frames(5);
    expect(nav.target).toEqual(t);
    nav.keys.clear();
  });

  it("flies to an object, then lets the visitor turn around it", async () => {
    const { nav, until } = await renderWithEyes();
    act(() => nav.inspect(bay().exhibit.id, "model"));
    expect(await until(() => orbit.props !== null)).toBe(true);
    expect(orbit.props).toMatchObject({ makeDefault: true, enableRotate: true, enablePan: false });
  });

  it("flies to a picture, then lets the visitor pan and zoom it", async () => {
    media.matches = true; // arrives at once
    const { nav, until } = await renderWithEyes();
    act(() => nav.inspect(PLAN.bays[0]!.exhibit.id, "image"));
    expect(await until(() => orbit.props !== null)).toBe(true);
    expect(orbit.props).toMatchObject({ enableRotate: false, enablePan: true, enableDamping: false });
  });

  it("flies to a station and stays, its own panel being the interface", async () => {
    media.matches = true;
    const { nav, frames } = await renderWithEyes();
    const st = PLAN.stations[0]!;
    act(() => nav.inspect(st.id, "model"));
    await frames(3);
    expect(camera.position.distanceTo(new THREE.Vector3(...st.eye))).toBeLessThan(0.05);
    expect(orbit.props).toBeNull();
  });

  it("gives the camera back to the walk from exactly where it is", async () => {
    media.matches = true;
    const { nav, frames } = await renderWithEyes();
    act(() => nav.inspect(bay().exhibit.id, "model"));
    await frames(3);
    const at = camera.position.clone();
    act(() => nav.back());
    await frames(0);
    expect(nav.pose.x).toBeCloseTo(at.x);
    expect(nav.pose.z).toBeCloseTo(at.z);
  });

  it("turns and zooms an object with the keyboard", async () => {
    media.matches = true;
    const controls = fakeControls();
    const { nav, frames } = await renderWithEyes({ controls });
    act(() => nav.inspect(bay().exhibit.id, "model"));
    await frames(2);
    const press = (key: string, target: EventTarget = window) => {
      const e = new KeyboardEvent("keydown", { key, cancelable: true, bubbles: true });
      target.dispatchEvent(e);
      return e;
    };
    expect(press("+").defaultPrevented).toBe(true);
    expect(controls.dollyIn).toHaveBeenCalled();
    press("-");
    expect(controls.dollyOut).toHaveBeenCalled();
    press("ArrowLeft");
    press("ArrowRight");
    expect(controls.setAzimuthalAngle).toHaveBeenCalledTimes(2);
    press("ArrowUp");
    press("ArrowDown");
    expect(controls.setPolarAngle).toHaveBeenCalledTimes(2);
    expect(press("a").defaultPrevented).toBe(false);
    expect(controls.update).toHaveBeenCalledTimes(6);

    const input = document.body.appendChild(document.createElement("input"));
    press("+", input);
    expect(controls.dollyIn).toHaveBeenCalledTimes(1); // typing is not zooming
    input.remove();
  });

  it("moves a picture with the arrows", async () => {
    media.matches = true;
    const controls = fakeControls();
    const { nav, frames } = await renderWithEyes({ controls });
    act(() => nav.inspect(PLAN.bays[0]!.exhibit.id, "image"));
    await frames(2);
    for (const key of ["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"]) {
      const before = camera.position.clone();
      window.dispatchEvent(new KeyboardEvent("keydown", { key, cancelable: true }));
      expect(camera.position.distanceTo(before)).toBeGreaterThan(0.1);
    }
    expect(controls.update).toHaveBeenCalledTimes(4);
  });

  it("leaves a picture when the visitor drags it away or wheels back, not when zoomed in", async () => {
    media.matches = true;
    const controls = fakeControls();
    const { nav, frames } = await renderWithEyes({ controls });
    const id = PLAN.bays[0]!.exhibit.id;
    act(() => nav.inspect(id, "image"));
    await frames(2);
    const pointer = (type: string, x: number, y: number, isPrimary = true) =>
      canvas.dispatchEvent(Object.assign(new Event(type), { clientX: x, clientY: y, isPrimary }));
    pointer("pointerdown", 100, 100);
    pointer("pointermove", 104, 102); // a tremor
    expect(nav.get().inspect).not.toBeNull();
    pointer("pointermove", 100, 100, false); // a second finger
    pointer("pointerup", 100, 100);
    pointer("pointermove", 160, 100); // no button held
    expect(nav.get().inspect).not.toBeNull();
    await act(async () => {
      pointer("pointerdown", 100, 100);
      pointer("pointermove", 160, 100);
    });
    expect(nav.get().inspect).toBeNull(); // dragged away: back to the walk

    act(() => nav.inspect(id, "image"));
    await frames(2);
    await act(async () => void canvas.dispatchEvent(Object.assign(new Event("wheel"), { deltaY: -50 })));
    expect(nav.get().inspect).not.toBeNull(); // wheeling in zooms
    await act(async () => void canvas.dispatchEvent(Object.assign(new Event("wheel"), { deltaY: 50 })));
    expect(nav.get().inspect).toBeNull();

    act(() => nav.inspect(id, "image"));
    await frames(2);
    camera.position.lerp(controls.target, 0.5); // zoomed in
    await act(async () => {
      pointer("pointerdown", 100, 100);
      pointer("pointermove", 160, 100);
      canvas.dispatchEvent(Object.assign(new Event("wheel"), { deltaY: 50 }));
    });
    expect(nav.get().inspect).not.toBeNull(); // zoomed in, a drag moves the picture
    pointer("pointercancel", 0, 0);
  });
});
