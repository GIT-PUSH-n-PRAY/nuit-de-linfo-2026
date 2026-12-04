// The guided tour's kiosk in the rotunda, rendered by the three.js test renderer (no GPU): where it
// stands, its pointer target (hover, click, the end of a drag), and the floor ring that lights up
// while the visitor is at it. Lettering and finishes are stubbed.
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act } from "react";
import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createNav, type Nav } from "../../components/three/museum/nav";
import { exhibits } from "../../lib/exhibits";
import { rooms } from "../../lib/rooms";
import { GUIDE_STATION, museumPlan } from "../../three/museumPlan";
import { GuideKiosk } from "./GuideKiosk";

vi.mock("@react-three/drei", () => ({ Text: () => null }));
vi.mock("../../components/three/museum/finishes", async () => {
  const { MeshStandardMaterial } = await import("three");
  return { useTrim: () => new MeshStandardMaterial() };
});

const PLAN = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);
const ID = GUIDE_STATION.id;

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;
type Node = View["scene"];
let view: View | null = null;
afterEach(async () => {
  await view?.unmount();
  view = null;
  document.body.style.cursor = "";
});

async function renderKiosk() {
  const nav: Nav = createNav(PLAN);
  const onSelect = vi.fn();
  view = await ReactThreeTestRenderer.create(<GuideKiosk nav={nav} onSelect={onSelect} />);
  const root = view.scene.children[0]!;
  const target = root.findAll((n: Node) => typeof n.props.onClick === "function")[0]!;
  const ring = root.children.find((n) => (n.instance as THREE.Mesh).geometry instanceof THREE.RingGeometry)!.instance as THREE.Mesh<
    THREE.BufferGeometry,
    THREE.MeshBasicMaterial
  >;
  const frames = (n: number) => act(() => view!.advanceFrames(n, 0.1));
  return { root, nav, onSelect, target, ring, frames };
}

describe("the guided tour's kiosk", () => {
  it("stands at its station, its screen turned to the centre of the rotunda", async () => {
    const { root } = await renderKiosk();
    expect(root.instance.position.x).toBeCloseTo(GUIDE_STATION.x);
    expect(root.instance.position.z).toBeCloseTo(GUIDE_STATION.z);
    expect(root.instance.rotation.y).toBeCloseTo(Math.atan2(-GUIDE_STATION.x, -GUIDE_STATION.z));
  });

  it("is named on hover, starts the tour on a click, and ignores the end of a drag", async () => {
    const { target, nav, onSelect } = await renderKiosk();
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
    const { target, nav } = await renderKiosk();
    act(() => nav.set({ hover: "elsewhere" }));
    await act(() => view!.fireEvent(target, "onPointerOut"));
    expect(nav.get().hover).toBe("elsewhere");
  });

  it("lights its floor ring while the visitor is at it", async () => {
    const { ring, nav, frames } = await renderKiosk();
    await frames(5);
    expect(ring.material.opacity).toBe(0);
    act(() => nav.set({ focus: ID }));
    await frames(20);
    expect(ring.material.opacity).toBeGreaterThan(0.8);
    act(() => nav.set({ focus: null }));
    await frames(20);
    expect(ring.material.opacity).toBeLessThan(0.05);
  });

});
