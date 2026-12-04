// One exhibit of the chrono corridor (ExhibitStation), rendered by the three.js test renderer (no GPU):
// the picture on its wall, the vitrine and its model when there is one, the plaque, the pointer
// handlers, and the runtime handed to the corridor's single frame loop. Textures, models and
// lettering are stubbed.
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act } from "react";
import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { exhibits } from "../../../lib/exhibits";
import { HALF_WIDTH, museumLayout, type Station } from "../../../three/museumLayout";
import { ExhibitStation, type StationRuntime } from "./ExhibitStation";

vi.mock("@react-three/drei", async () => {
  const { Group, Mesh, BoxGeometry, MeshStandardMaterial } = await import("three");
  const useGLTF = Object.assign(
    () => {
      const scene = new Group();
      scene.add(new Mesh(new BoxGeometry(2, 4, 2), new MeshStandardMaterial()));
      return { scene };
    },
    { preload: () => {} },
  );
  return { useGLTF, Text: () => null };
});
vi.mock("./useWingMaterials", async () => {
  const { MeshStandardMaterial, MeshPhysicalMaterial, Texture } = await import("three");
  return {
    useWingMaterials: () => ({
      wall: new MeshStandardMaterial(),
      ceiling: new MeshStandardMaterial(),
      trim: new MeshStandardMaterial(),
      floor: { map: new Texture(), normalMap: new Texture(), roughnessMap: new Texture(), envMap: new Texture(), color: "#888", mirror: 0.5 },
      glass: new MeshPhysicalMaterial(),
      light: "#fff",
      fog: "#000",
    }),
  };
});
vi.mock("../../../three/memoryMaterial", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../three/memoryMaterial")>()),
  useImageTexture: () => null,
}));

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;
type Node = View["scene"];
let view: View | null = null;
afterEach(async () => {
  await view?.unmount();
  view = null;
  document.body.style.cursor = "";
});

// one real station, in both wings, with and without a 3D model (the catalogue need not have all four)
const BASE = museumLayout(exhibits).stations[0]!;
const variant = (wing: Station["wing"], model: boolean): Station => ({
  ...BASE,
  wing,
  exhibit: { ...BASE.exhibit, model3d: model ? "/models/test.glb" : undefined },
});
const KINDS = [
  ["an archive picture", variant("archives", false)],
  ["an archive object in its vitrine", variant("archives", true)],
  ["an observatory picture", variant("observatoire", false)],
  ["an observatory object in its vitrine", variant("observatoire", true)],
] as const;

async function renderStation(station: Station) {
  const onHover = vi.fn();
  const onSelect = vi.fn();
  const runtimes = new Map<string, StationRuntime | null>();
  const register = vi.fn((id: string, rt: StationRuntime | null) => void runtimes.set(id, rt));
  view = await ReactThreeTestRenderer.create(
    <ExhibitStation station={station} faded={false} active accent="#7cf" onHover={onHover} onSelect={onSelect} registerRuntime={register} />,
  );
  await act(() => new Promise((r) => setTimeout(r, 0))); // the model's Suspense
  /** the meshes and groups that answer the pointer */
  const targets = view.scene.findAll((n: Node) => typeof n.props.onClick === "function");
  return { onHover, onSelect, register, runtime: () => runtimes.get(station.exhibit.id), targets };
}

describe("an exhibit station", () => {
  it.each(KINDS)("hangs %s on its side of the corridor and hands its runtime to the frame loop", async (_label, station) => {
    const { runtime, register } = await renderStation(station);
    const rt = runtime()!;
    expect(rt).toMatchObject({ z: station.z, archives: station.wing === "archives", faded: false, active: true });
    expect(rt.root).toBeInstanceOf(THREE.Group);
    expect(rt.plaque).toBeInstanceOf(THREE.Group);
    expect(rt.edge).toBeInstanceOf(THREE.MeshBasicMaterial);
    expect(rt.spin === null).toBe(!station.exhibit.model3d); // only a model turns

    const wall = rt.root!.children[0]!;
    expect(wall.position.x).toBeCloseTo(station.side * (HALF_WIDTH - 0.06));
    expect(wall.position.z).toBeCloseTo(station.z);

    await view!.unmount();
    view = null;
    expect(register).toHaveBeenLastCalledWith(station.exhibit.id, null);
  });

  it.each(KINDS)("names %s on hover and opens it on a click", async (_label, station) => {
    const { targets, onHover, onSelect } = await renderStation(station);
    expect(targets).toHaveLength(station.exhibit.model3d ? 2 : 1); // the picture, and the model
    for (const target of targets) {
      await act(() => view!.fireEvent(target, "onPointerOver", { stopPropagation: vi.fn() }));
      expect(onHover).toHaveBeenLastCalledWith(station.exhibit.id);
      expect(document.body.style.cursor).toBe("pointer");
      await act(() => view!.fireEvent(target, "onPointerOut"));
      expect(onHover).toHaveBeenLastCalledWith(null);
      expect(document.body.style.cursor).toBe("");
      await act(() => view!.fireEvent(target, "onClick", { stopPropagation: vi.fn() }));
      expect(onSelect).toHaveBeenLastCalledWith(station.exhibit.id);
    }
    expect(onSelect).toHaveBeenCalledTimes(targets.length);
  });

  it("fits a model in its vitrine, whatever its size", async () => {
    const station = KINDS.find(([, s]) => s.exhibit.model3d)![1];
    const { runtime } = await renderStation(station);
    const box = new THREE.Box3().setFromObject(runtime()!.spin!);
    const size = box.getSize(new THREE.Vector3());
    expect(Math.max(size.x, size.y, size.z)).toBeCloseTo(0.72); // a 4 m model scaled down
  });

  it("frees its picture's material when it leaves", async () => {
    const station = KINDS[0]![1];
    const dispose = vi.spyOn(THREE.ShaderMaterial.prototype, "dispose");
    await renderStation(station);
    await view!.unmount();
    view = null;
    expect(dispose).toHaveBeenCalled();
  });
});
