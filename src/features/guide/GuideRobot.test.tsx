// Nova and the tour's director (GuideRobot), rendered by the three.js test renderer (no GPU) and
// driven by the real guide store over the real museum's stops. The model is a stand-in with the four
// clips; the visitor's own walking (Navigator) is simulated by settling the camera where the
// director sends it. Covers: appearing once compiled, walking to a stop with the visitor following,
// framing the stop and starting the commentary, the next stop, pausing and resuming (rejoining Nova
// first), leaving (wave, walk home, gone), and reduced motion.
import { useStore } from "@react-three/fiber";
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act, useLayoutEffect } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createNav, type Nav } from "../../components/three/museum/nav";
import { exhibits } from "../../lib/exhibits";
import { rooms } from "../../lib/rooms";
import { media } from "../../test/setup";
import { museumPlan } from "../../three/museumPlan";
import GuideRobot from "./GuideRobot";
import { createGuide, type Guide } from "./store";
import { buildStops, homeOf, type Stop } from "./tour";

vi.mock("@react-three/drei", async () => {
  const { Group, Mesh, BoxGeometry, MeshStandardMaterial, AnimationClip } = await import("three");
  const useGLTF = Object.assign(
    () => {
      const scene = new Group();
      scene.add(new Mesh(new BoxGeometry(0.5, 2, 0.5), new MeshStandardMaterial({ name: "Main" })));
      const animations = ["Idle", "Walking", "Wave", "Yes"].map((name) => new AnimationClip(name, 1, []));
      return { scene, animations };
    },
    { preload: () => {} },
  );
  return { useGLTF };
});
vi.mock("../../components/three/museum/gpu", () => ({ texturesOf: () => [], upload: vi.fn(async () => {}) }));

const PLAN = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);
const STOPS: Stop[] = buildStops(PLAN);

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;
let view: View | null = null;

/** the stub GPU never links a shader, so three.js's compileAsync would wait forever. Rendered before
 * Nova, so its layout effect runs before Nova's. */
function Compiler() {
  const store = useStore();
  useLayoutEffect(() => {
    const gl = store.getState().gl;
    gl.compileAsync = (async (o: THREE.Object3D) => o) as unknown as typeof gl.compileAsync;
  }, [store]);
  return null;
}

beforeEach(() => {
  media.matches = false;
});
afterEach(async () => {
  await view?.unmount();
  view = null;
});

async function startTour() {
  const nav: Nav = createNav(PLAN);
  const guide: Guide = createGuide(STOPS.length);
  guide.start();
  view = await ReactThreeTestRenderer.create(
    <>
      <Compiler />
      <GuideRobot nav={nav} guide={guide} stops={STOPS} />
    </>,
  );
  await act(async () => {
    for (let i = 0; i < 3; i++) await new Promise((r) => setTimeout(r, 0));
  });
  const robot = view.scene.children.find((c) => c.instance instanceof THREE.Group)!.instance as THREE.Group;
  const frames = (n: number) => act(async () => void (await view!.advanceFrames(n, 0.05)));
  /** the visitor arrives where the director sent the camera */
  const settle = () => {
    Object.assign(nav.pose, nav.target);
    nav.path = [];
  };
  /** runs frames until the condition holds (Nova walks a long way across the museum) */
  const until = async (cond: () => boolean, max = 4000) => {
    for (let i = 0; i < max && !cond(); i += 20) await frames(20);
    return cond();
  };
  return { nav, guide, robot, frames, settle, until };
}

const near = (robot: THREE.Group, p: { x: number; z: number }) => Math.hypot(robot.position.x - p.x, robot.position.z - p.z) < 0.05;

describe("Nova, the guide robot", () => {
  it("appears at the kiosk once compiled, and starts the tour", async () => {
    const { guide, robot } = await startTour();
    expect(guide.get().status).toBe("running");
    expect(robot.visible).toBe(true);
    const home = homeOf();
    expect(robot.position.x).toBeCloseTo(home.x);
    expect(robot.position.z).toBeCloseTo(home.z);
  });

  it("walks to the first stop with the visitor following, then frames it and starts the commentary", async () => {
    const { nav, guide, robot, frames, settle, until } = await startTour();
    const lead = vi.spyOn(nav, "lead");
    const goTo = vi.spyOn(nav, "goTo");
    await frames(20);
    expect(lead).toHaveBeenCalled(); // the visitor walks behind Nova

    const first = STOPS[0]!;
    expect(await until(() => near(robot, first.robot))).toBe(true);
    await frames(1);
    expect(goTo).toHaveBeenLastCalledWith(first.view.x, first.view.z, { yaw: first.view.yaw, pitch: first.view.pitch });
    settle();
    await frames(2);
    expect(guide.get()).toMatchObject({ stop: 0, phase: "talk" });
    await frames(60); // the gesture ends, Nova idles
  });

  it("walks on to the next stop when the commentary is over", async () => {
    const { guide, robot, frames, settle, until } = await startTour();
    await until(() => near(robot, STOPS[0]!.robot));
    await frames(1);
    settle();
    await frames(2);
    act(() => guide.spoken());
    expect(guide.get()).toMatchObject({ stop: 1, phase: "walk" });
    expect(await until(() => near(robot, STOPS[1]!.robot))).toBe(true);
  });

  it("waits during a pause, and has the visitor rejoin it first when they wandered off", async () => {
    const { nav, guide, robot, frames, settle, until } = await startTour();
    await frames(10);
    act(() => guide.pause());
    const at = robot.position.clone();
    await frames(20);
    expect(robot.position.distanceTo(at)).toBeLessThan(1e-6); // Nova stays put

    nav.target.x += 20; // the visitor walks away during the pause
    const goTo = vi.spyOn(nav, "goTo");
    act(() => guide.resume());
    await frames(1);
    expect(goTo).toHaveBeenCalled(); // back behind Nova first
    settle();
    await frames(2);
    expect(await until(() => near(robot, STOPS[0]!.robot))).toBe(true); // then the walk goes on
  });

  it("goes back to the commentary's view when resumed mid-commentary", async () => {
    const { nav, guide, robot, frames, settle, until } = await startTour();
    await until(() => near(robot, STOPS[0]!.robot));
    await frames(1);
    settle();
    await frames(2);
    act(() => guide.pause());
    nav.teleport({ x: 0, z: 0, yaw: 0, pitch: 0 });
    const goTo = vi.spyOn(nav, "goTo");
    act(() => guide.resume());
    await frames(1);
    expect(goTo).toHaveBeenLastCalledWith(STOPS[0]!.view.x, STOPS[0]!.view.z, expect.anything());
  });

  it("waves goodbye, walks home to the kiosk and leaves", async () => {
    const { guide, robot, frames, until } = await startTour();
    await frames(30);
    act(() => guide.exit());
    expect(guide.get().status).toBe("leaving");
    const at = robot.position.clone();
    await frames(10); // the wave
    expect(robot.position.distanceTo(at)).toBeLessThan(1e-6);
    expect(await until(() => guide.get().status === "off")).toBe(true);
    expect(near(robot, homeOf())).toBe(true);
  });

  it("is at each stop at once with reduced motion", async () => {
    media.matches = true;
    const { robot, frames } = await startTour();
    await frames(2);
    expect(near(robot, STOPS[0]!.robot)).toBe(true);
  });
});
