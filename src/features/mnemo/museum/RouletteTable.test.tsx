// MNÉMO's roulette table in the museum's rotunda, rendered by the three.js test renderer (no GPU).
// Models and lettering are stubbed: what is tested is the table as the museum and the game drive it.
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { createNav, type Nav } from "../../../components/three/museum/nav";
import { exhibits } from "../../../lib/exhibits";
import { rooms } from "../../../lib/rooms";
import { media } from "../../../test/setup";
import { MNEMO_STATION, museumPlan } from "../../../three/museumPlan";
import MnemoStation from "./RouletteTable";
import { createTableLink, type TableLink } from "./tableLink";

vi.mock("@react-three/drei", async () => {
  const { Group, Mesh, BoxGeometry, MeshStandardMaterial } = await import("three");
  const useGLTF = Object.assign(
    () => {
      const scene = new Group();
      scene.add(new Mesh(new BoxGeometry(1, 2, 1), new MeshStandardMaterial()));
      return { scene };
    },
    { preload: () => {} },
  );
  const { useEffect } = await import("react");
  // troika lays a text out, then calls onSync with the mesh: here, as soon as it is mounted
  function Text({ children, onSync }: { children?: unknown; onSync?: (mesh: { text: string }) => void }) {
    useEffect(() => onSync?.({ text: String(children) }), [children, onSync]);
    return null;
  }
  return { useGLTF, Text, Billboard: ({ children }: { children?: unknown }) => <group>{children as never}</group> };
});

const PLAN = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);
const ID = MNEMO_STATION.id;

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;
type Instance = View["scene"];
let view: View | null = null;
let now = 0;

beforeEach(() => {
  now = 0;
  vi.spyOn(performance, "now").mockImplementation(() => now);
  vi.spyOn(THREE.TextureLoader.prototype, "loadAsync").mockImplementation(async () => new THREE.Texture());
});
afterEach(async () => {
  await view?.unmount();
  view = null;
  document.body.style.cursor = "";
});

async function renderTable({ plan = PLAN }: { plan?: typeof PLAN } = {}) {
  const nav: Nav = createNav(plan);
  const link: TableLink = createTableLink(() => media.matches);
  const onSelect = vi.fn();
  view = await ReactThreeTestRenderer.create(<MnemoStation nav={nav} link={link} onSelect={onSelect} />);
  const root = view.scene.children[0]!;
  const find = (test: (n: Instance) => boolean) => root.findAll(test)[0]!;
  /** the table's pointer target: the group carrying its handlers */
  const target = find((n) => typeof n.props.onPointerOver === "function" && typeof n.props.onClick === "function");
  /** the brass selection ring on the floor (the wheel has rings of its own, deeper down) */
  const ring = root.children.find((n) => (n.instance as THREE.Mesh).geometry instanceof THREE.RingGeometry)!
    .instance as THREE.Mesh<THREE.BufferGeometry, THREE.MeshBasicMaterial>;
  return { ...view, root, nav, link, onSelect, target, ring };
}

const frames = (n: number, dt = 0.1) => act(() => view!.advanceFrames(n, dt));

describe("MNÉMO's roulette table", () => {
  it("stands at its station in the rotunda", async () => {
    const { root } = await renderTable();
    const station = PLAN.stations.find((s) => s.id === ID)!;
    expect(root.instance.position.x).toBeCloseTo(station.x);
    expect(root.instance.position.z).toBeCloseTo(station.z);
  });

  it("is absent from a museum without its station", async () => {
    view = await ReactThreeTestRenderer.create(
      <MnemoStation nav={createNav({ ...PLAN, stations: [] })} link={createTableLink(() => false)} onSelect={vi.fn()} />,
    );
    expect(view.scene.children).toHaveLength(0);
  });

  it("is named on hover, walked up to on a click, and ignores the end of a drag", async () => {
    const { target, nav, onSelect } = await renderTable();
    await act(() => view!.fireEvent(target, "onPointerOver", { stopPropagation: vi.fn() }));
    expect(nav.get().hover).toBe(ID);
    expect(document.body.style.cursor).toBe("pointer");
    await act(() => view!.fireEvent(target, "onPointerMove", { stopPropagation: vi.fn() }));

    await act(() => view!.fireEvent(target, "onClick", { stopPropagation: vi.fn(), delta: 12 }));
    expect(onSelect).not.toHaveBeenCalled();
    await act(() => view!.fireEvent(target, "onClick", { stopPropagation: vi.fn(), delta: 0 }));
    expect(onSelect).toHaveBeenCalledWith(ID, "model");

    await act(() => view!.fireEvent(target, "onPointerOut"));
    expect(nav.get().hover).toBeNull();
    expect(document.body.style.cursor).toBe("");
  });

  it("lights its ring while the visitor is at the table, and dims it once the game is open", async () => {
    const { ring, nav } = await renderTable();
    await frames(5);
    expect(ring.material.opacity).toBe(0);

    act(() => nav.set({ focus: ID }));
    await frames(20);
    expect(ring.material.opacity).toBeGreaterThan(0.8);

    act(() => nav.inspect(ID, "model"));
    await frames(20);
    expect(ring.material.opacity).toBeLessThan(0.05);
  });

  it("turns slowly while nobody plays, and stops for a visitor", async () => {
    const { link, nav } = await renderTable();
    const start = link.controller.rotation;
    await frames(10);
    const turned = link.controller.rotation;
    expect(turned).toBeGreaterThan(start); // the next spin starts from where the wheel stopped

    act(() => nav.set({ hover: ID }));
    await frames(10);
    expect(link.controller.rotation).toBe(turned);
  });

  it("does not idle with reduced motion", async () => {
    media.matches = true;
    const { link } = await renderTable();
    const start = link.controller.rotation;
    await frames(10);
    expect(link.controller.rotation).toBe(start);
  });

  it("animates the ball to the year the game decided, then stays on it", async () => {
    const { link } = await renderTable();
    let year: number | null = null;
    act(() => void link.controller.spin()!.then((y) => (year = y)));
    expect(link.controller.state).toBe("spinning");
    expect(link.controller.spin()).toBeNull(); // one spin at a time

    now = 500;
    await frames(1);
    expect(year).toBeNull();
    now = 60_000;
    await frames(1);
    await act(() => Promise.resolve());
    expect(year).toBe(link.controller.year);
    expect(link.controller.state).toBe("landed");

    const landed = link.controller.rotation;
    await frames(10);
    expect(link.controller.rotation).toBe(landed); // no idle turn on a landed ball
  });

  it("raises a plaque with the landed year for the visitor at the table, hidden otherwise", async () => {
    const { root, link, nav } = await renderTable();
    const frame = root.findAll((n) => (n.instance as THREE.Mesh).geometry instanceof THREE.PlaneGeometry)[0]!;
    const plaque = frame.parent!.parent!.instance as THREE.Group;
    act(() => nav.set({ focus: ID }));
    await frames(3);
    expect(plaque.visible).toBe(false); // nothing landed yet

    const spin = link.controller.spin()!;
    act(() => link.controller.skip());
    await act(async () => void (await spin));
    now = 10_000;
    await frames(1);
    expect(plaque.visible).toBe(true);
    now = 11_000;
    await frames(1);
    expect(plaque.scale.x).toBeCloseTo(1);

    act(() => nav.set({ focus: null }));
    await frames(1);
    expect(plaque.visible).toBe(false); // walked away: the wheel keeps its pocket lit, the plaque goes
  });

  it("lands at once when the tab is hidden (animation frames stop there)", async () => {
    const { link } = await renderTable();
    const spin = link.controller.spin()!;
    const hidden = vi.spyOn(document, "hidden", "get").mockReturnValue(true);
    act(() => void document.dispatchEvent(new Event("visibilitychange")));
    await act(async () => void (await spin));
    expect(link.controller.state).toBe("landed");
    hidden.mockRestore();
  });

  it("can be skipped to the end of the spin", async () => {
    const { link } = await renderTable();
    const spin = link.controller.spin()!;
    act(() => link.controller.skip());
    await act(async () => void (await spin));
    expect(link.controller.state).toBe("landed");
  });

  it("hands the game an idle wheel when it leaves the scene", async () => {
    const { link, unmount } = await renderTable();
    await unmount();
    view = null;
    await expect(link.controller.spin()).resolves.toBeTypeOf("number");
  });
});
