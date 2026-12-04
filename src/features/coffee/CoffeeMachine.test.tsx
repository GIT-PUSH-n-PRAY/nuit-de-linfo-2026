// The Litha espresso counter in the rotunda (CoffeeMachine), rendered by the three.js test renderer
// (no GPU) and driven by the real CoffeeLink: where it stands, its pointer target, its floor ring,
// and the machine following the screen: the gauge's needle climbs to 9 bars, the coffee runs, the
// drink fills its vessel layer after layer and stays served. Finishes and lettering are stubbed.
import { useStore } from "@react-three/fiber";
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act, useLayoutEffect } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createNav, type Nav } from "../../components/three/museum/nav";
import { exhibits } from "../../lib/exhibits";
import { rooms } from "../../lib/rooms";
import { media } from "../../test/setup";
import { COFFEE_ANGLE, COFFEE_STATION, museumPlan } from "../../three/museumPlan";
import CoffeeStation from "./CoffeeMachine";
import { createCoffeeLink, type CoffeeLink } from "./coffeeLink";

vi.mock("@react-three/drei", async () => {
  const { BoxGeometry } = await import("three");
  return {
    Text: () => null,
    RoundedBox: ({ args, material, position }: { args: [number, number, number]; material: unknown; position: [number, number, number] }) => (
      <mesh geometry={new BoxGeometry(...args)} material={material as never} position={position} />
    ),
  };
});
vi.mock("../../components/three/museum/finishes", async () => {
  const { MeshStandardMaterial } = await import("three");
  return { useTrim: () => new MeshStandardMaterial(), useFinish: () => new MeshStandardMaterial() };
});
vi.mock("../../components/three/museum/Prepared", async () => {
  const { Fragment } = await import("react");
  return { Ready: Fragment };
});

const PLAN = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);
const ID = COFFEE_STATION.id;

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;
type Node = View["scene"];
let view: View | null = null;

/** the stub GPU has no texture upload: the counter puts its dial on the GPU at once */
function NoUpload() {
  const store = useStore();
  useLayoutEffect(() => {
    store.getState().gl.initTexture = () => {};
  }, [store]);
  return null;
}

/** jsdom has no 2D canvas: a context that takes every call, to draw the gauge's dial */
const ctx2d = new Proxy({} as Record<string, unknown>, { get: (t, k) => (k in t ? t[k as string] : () => {}), set: (t, k, v) => ((t[k as string] = v), true) });

beforeEach(() => {
  media.matches = false;
  vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx2d as unknown as CanvasRenderingContext2D);
});
afterEach(async () => {
  await view?.unmount();
  view = null;
  document.body.style.cursor = "";
  vi.restoreAllMocks();
});

async function renderCounter(link: CoffeeLink = createCoffeeLink()) {
  const nav: Nav = createNav(PLAN);
  const onSelect = vi.fn();
  view = await ReactThreeTestRenderer.create(
    <>
      <NoUpload />
      <CoffeeStation nav={nav} link={link} onSelect={onSelect} />
    </>,
  );
  const root = view.scene.children.find((n) => n.instance instanceof THREE.Group && n.instance.position.x === COFFEE_STATION.x)!;
  const all = () => root.findAll((n: Node) => n.instance instanceof THREE.Object3D).map((n) => n.instance as THREE.Object3D);
  const target = root.findAll((n: Node) => typeof n.props.onClick === "function")[0]!;
  const ring = all().find((o) => (o as THREE.Mesh).geometry instanceof THREE.RingGeometry) as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  const needle = all().find((o) => o instanceof THREE.Group && o.position.y === 0.555)!;
  /** the stream: the open cylinder under the spout */
  const stream = all().find(
    (o) => (o as THREE.Mesh).geometry instanceof THREE.CylinderGeometry && ((o as THREE.Mesh).geometry as THREE.CylinderGeometry).parameters.openEnded,
  ) as THREE.Mesh;
  /** the drink's layers: the unit cylinders inside the vessel */
  const layers = () =>
    all().filter(
      (o) =>
        (o as THREE.Mesh).geometry instanceof THREE.CylinderGeometry &&
        ((o as THREE.Mesh).geometry as THREE.CylinderGeometry).parameters.radiusTop === 1 &&
        !((o as THREE.Mesh).geometry as THREE.CylinderGeometry).parameters.openEnded,
    ) as THREE.Mesh[];
  const frames = (n: number) => act(() => view!.advanceFrames(n, 0.1));
  return { root, nav, link, onSelect, target, ring, needle, stream, layers, frames };
}

describe("the Litha espresso counter", () => {
  it("stands at its station in the rotunda", async () => {
    const { root } = await renderCounter();
    expect(root.instance.position.z).toBeCloseTo(COFFEE_STATION.z);
    expect(root.instance.rotation.y).toBeCloseTo(-COFFEE_ANGLE);
  });

  it("is named on hover, opened by a click, and ignores the end of a drag", async () => {
    const { target, nav, onSelect } = await renderCounter();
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

  it("lights its floor ring while the visitor is at it, not once it is open", async () => {
    const { ring, nav, frames } = await renderCounter();
    await frames(3);
    expect(ring.material.opacity).toBe(0);
    act(() => nav.set({ focus: ID }));
    await frames(20);
    expect(ring.material.opacity).toBeGreaterThan(0.8);
    act(() => nav.set({ inspect: { id: ID, mode: "model" } } as never));
    await frames(20);
    expect(ring.material.opacity).toBeLessThan(0.05);
  });

  it("brews: the needle climbs to 9 bars, the coffee runs, the drink fills its glass and stays served", async () => {
    const { link, needle, stream, layers, frames } = await renderCounter();
    await frames(2);
    expect(needle.rotation.z).toBeCloseTo(-((-135 * Math.PI) / 180)); // 0 bars
    expect(layers().every((l) => !l.visible)).toBe(true);

    act(() => link.brew("espresso"));
    link.advance(0.5);
    await frames(30);
    const nine = -((-135 + (9 / 12) * 270) * Math.PI) / 180;
    expect(Math.abs(needle.rotation.z - nine)).toBeLessThan(0.15);
    expect(stream.visible).toBe(true);
    const half = layers().filter((l) => l.visible);
    expect(half.length).toBeGreaterThan(0);

    link.advance(1);
    act(() => link.serve());
    await frames(30);
    expect(stream.visible).toBe(false);
    expect(Math.abs(needle.rotation.z + (-135 * Math.PI) / 180)).toBeLessThan(0.05); // back to 0
    expect(layers().filter((l) => l.visible)).toHaveLength(2); // espresso and its crema
  });

  it("serves each drink in its own vessel, in its own colours", async () => {
    const { link, layers, frames, root } = await renderCounter();
    act(() => link.brew("latte-macchiato"));
    link.advance(1);
    act(() => link.serve());
    await frames(2);
    expect(layers().filter((l) => l.visible)).toHaveLength(3); // milk, coffee, foam
    const colours = layers().map((l) => (l.material as THREE.MeshStandardMaterial).color.getHexString());
    expect(colours).toContain("f2ece1");
    // one vessel shown: the mug (a lathe with a handle)
    const vessels = root.findAll((n: Node) => n.instance instanceof THREE.Group && n.instance.children.some((c) => (c as THREE.Mesh).geometry instanceof THREE.LatheGeometry));
    expect(vessels.filter((v) => v.instance.visible)).toHaveLength(1);

    act(() => link.brew("cappuccino"));
    link.advance(0.3);
    await frames(2);
    expect(vessels.filter((v) => v.instance.visible)).toHaveLength(1);
  });

  it("does not animate the gauge or the stream with reduced motion", async () => {
    media.matches = true;
    const { link, needle, stream, frames } = await renderCounter();
    act(() => link.brew("ristretto"));
    link.advance(0.4);
    await frames(1);
    expect(needle.rotation.z).toBeCloseTo(-((-135 + (9 / 12) * 270) * Math.PI) / 180);
    expect(stream.visible).toBe(false);
  });

  it("frees its materials and geometries when it leaves", async () => {
    const { root } = await renderCounter();
    const mats = new Set<THREE.Material>();
    root.findAll((n: Node) => n.instance instanceof THREE.Mesh).forEach((n) => mats.add((n.instance as THREE.Mesh).material as THREE.Material));
    const spies = [...mats].filter((m) => m instanceof THREE.MeshStandardMaterial && m.color.getHexString() === "2f6a3a").map((m) => vi.spyOn(m, "dispose"));
    await view!.unmount();
    view = null;
    for (const s of spies) expect(s).toHaveBeenCalled();
  });
});
