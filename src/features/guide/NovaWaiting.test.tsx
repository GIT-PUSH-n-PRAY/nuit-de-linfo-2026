// Nova waiting beside its kiosk (NovaWaiting), rendered by the three.js test renderer (no GPU):
// shown only while no tour is on, its pointer target (hover, click, the end of a drag), and its
// bubble that floats only when the visitor is near and motion is allowed. Model and lettering stubbed.
import { useStore } from "@react-three/fiber";
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act, useLayoutEffect } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createNav, type Nav } from "../../components/three/museum/nav";
import { exhibits } from "../../lib/exhibits";
import { rooms } from "../../lib/rooms";
import { media } from "../../test/setup";
import { GUIDE_STATION, museumPlan } from "../../three/museumPlan";
import NovaWaiting from "./NovaWaiting";
import { ROBOT_HEIGHT } from "./robotModel";
import { createGuide } from "./store";
import { homeOf } from "./tour";

vi.mock("@react-three/drei", async () => {
  const { Group, Mesh, BoxGeometry, MeshStandardMaterial, AnimationClip } = await import("three");
  const { Fragment } = await import("react");
  const useGLTF = Object.assign(
    () => {
      const scene = new Group();
      scene.add(new Mesh(new BoxGeometry(0.5, 2, 0.5), new MeshStandardMaterial({ name: "Main" })));
      return { scene, animations: [new AnimationClip("Idle", 1, [])] };
    },
    { preload: () => {} },
  );
  return { useGLTF, Text: () => null, Billboard: Fragment };
});

const PLAN = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);
const ID = GUIDE_STATION.id;

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;
type Node = View["scene"];
let view: View | null = null;
/** the test renderer's clock does not run: a moment into the bob, so the bubble is off its rest height */
function Moment() {
  const store = useStore();
  useLayoutEffect(() => {
    store.getState().clock.elapsedTime = 1;
  }, [store]);
  return null;
}

beforeEach(() => {
  media.matches = false;
});
afterEach(async () => {
  await view?.unmount();
  view = null;
  document.body.style.cursor = "";
});

async function renderNova() {
  const nav: Nav = createNav(PLAN);
  const guide = createGuide(3);
  const onSelect = vi.fn();
  view = await ReactThreeTestRenderer.create(
    <>
      <Moment />
      <NovaWaiting nav={nav} guide={guide} onSelect={onSelect} />
    </>,
  );
  const root = view.scene.children.find((n) => n.instance instanceof THREE.Group)!;
  const body = root.instance as THREE.Group;
  const target = root.findAll((n: Node) => typeof n.props.onClick === "function")[0]!;
  const bubble = root.children.find((n) => n.instance instanceof THREE.Group && Math.abs(n.instance.position.y - (ROBOT_HEIGHT + 0.42)) < 1e-6)!
    .instance as THREE.Group;
  const frames = (n: number) => act(() => view!.advanceFrames(n, 0.1));
  return { nav, guide, onSelect, body, target, bubble, frames };
}

describe("Nova waiting for visitors", () => {
  it("stands at its home beside the kiosk", async () => {
    const { body } = await renderNova();
    const home = homeOf();
    expect(body.position.x).toBeCloseTo(home.x);
    expect(body.position.z).toBeCloseTo(home.z);
    expect(body.rotation.y).toBeCloseTo(home.ry);
  });

  it("is shown while no tour is on, and while the tour's Nova is prepared", async () => {
    const { guide, body, frames } = await renderNova();
    await frames(1);
    expect(body.visible).toBe(true);
    act(() => guide.start());
    await frames(1);
    expect(body.visible).toBe(true); // loading
    act(() => guide.ready());
    await frames(1);
    expect(body.visible).toBe(false); // the tour's Nova took over
    act(() => guide.exit());
    act(() => guide.gone());
    await frames(1);
    expect(body.visible).toBe(true);
  });

  it("is named on hover, starts the tour on a click, and ignores the end of a drag", async () => {
    const { target, nav, onSelect } = await renderNova();
    await act(() => view!.fireEvent(target, "onPointerOver", { stopPropagation: vi.fn() }));
    expect(nav.get().hover).toBe(ID);
    expect(document.body.style.cursor).toBe("pointer");
    const move = { stopPropagation: vi.fn() };
    await act(() => view!.fireEvent(target, "onPointerMove", move));
    expect(move.stopPropagation).toHaveBeenCalled();
    await act(() => view!.fireEvent(target, "onClick", { stopPropagation: vi.fn(), delta: 12 }));
    expect(onSelect).not.toHaveBeenCalled();
    await act(() => view!.fireEvent(target, "onClick", { stopPropagation: vi.fn(), delta: 0 }));
    expect(onSelect).toHaveBeenCalledWith(ID, "model");
    await act(() => view!.fireEvent(target, "onPointerOut"));
    expect(nav.get().hover).toBeNull();
    expect(document.body.style.cursor).toBe("");
  });

  it("leaves another exhibit's hover alone when the pointer leaves", async () => {
    const { target, nav } = await renderNova();
    act(() => nav.set({ hover: "elsewhere" }));
    await act(() => view!.fireEvent(target, "onPointerOut"));
    expect(nav.get().hover).toBe("elsewhere");
  });

  it("floats its bubble when the visitor is near, and stays still when far away", async () => {
    const { nav, bubble, frames } = await renderNova();
    const home = homeOf();
    Object.assign(nav.pose, { x: home.x + 2, z: home.z });
    await frames(7);
    expect(bubble.position.y).not.toBeCloseTo(ROBOT_HEIGHT + 0.42, 4);
    await view!.unmount();

    const far = await renderNova();
    Object.assign(far.nav.pose, { x: home.x + 40, z: home.z });
    await far.frames(7);
    expect(far.bubble.position.y).toBeCloseTo(ROBOT_HEIGHT + 0.42, 6);
  });

  it("stays still with reduced motion", async () => {
    media.matches = true;
    const { nav, bubble, frames } = await renderNova();
    const home = homeOf();
    Object.assign(nav.pose, { x: home.x + 2, z: home.z });
    await frames(7);
    expect(bubble.position.y).toBeCloseTo(ROBOT_HEIGHT + 0.42, 6);
  });
});
