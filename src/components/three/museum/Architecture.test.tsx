// The chrono corridor's building (Architecture), rendered by the three.js test renderer (no GPU): one
// segment per wing with its instanced columns and skylights, walls at both ends, and the 2026 gateway
// only when both wings are there. Textures and lettering are stubbed.
import ReactThreeTestRenderer from "@react-three/test-renderer";
import * as THREE from "three";
import { afterEach, describe, expect, it, vi } from "vitest";
import { exhibits } from "../../../lib/exhibits";
import { HALF_WIDTH, HEIGHT, museumLayout } from "../../../three/museumLayout";
import { Architecture } from "./Architecture";

vi.mock("@react-three/drei", () => ({ Text: () => null }));
vi.mock("./useWingMaterials", async () => {
  const { MeshStandardMaterial, MeshPhysicalMaterial, Texture } = await import("three");
  return {
    useWingMaterials: (wing: string) => ({
      wall: new MeshStandardMaterial({ name: `${wing}-wall` }),
      ceiling: new MeshStandardMaterial(),
      trim: new MeshStandardMaterial({ name: `${wing}-trim` }),
      floor: { map: new Texture(), normalMap: new Texture(), roughnessMap: new Texture(), envMap: new Texture(), color: "#888", mirror: 0.5 },
      glass: new MeshPhysicalMaterial(),
      light: "#fff",
      fog: "#000",
    }),
  };
});

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;
let view: View | null = null;
afterEach(async () => {
  await view?.unmount();
  view = null;
});

const BOTH = museumLayout(exhibits);
const PAST = museumLayout(exhibits.filter((e) => e.year <= 2026));

const instanced = (v: View) => v.scene.findAll((n) => n.instance instanceof THREE.InstancedMesh).map((n) => n.instance as THREE.InstancedMesh);
const position = (mesh: THREE.InstancedMesh, i: number) => {
  const m = new THREE.Matrix4();
  mesh.getMatrixAt(i, m);
  return new THREE.Vector3().setFromMatrixPosition(m);
};

describe("chrono corridor architecture", () => {
  it("builds both wings, with the 2026 gateway between them", async () => {
    expect(BOTH.threshold).not.toBeNull();
    view = await ReactThreeTestRenderer.create(<Architecture layout={BOTH} accent="#7cf" />);
    const walls = new Set(BOTH.segments.map((s) => s.wing));
    expect(walls).toEqual(new Set(["archives", "observatoire"]));

    const meshes = instanced(view);
    expect(meshes.length).toBeGreaterThan(0);
    // archive columns stand against the walls, in pairs: the first two instances face each other
    // (the skylight beams share the wall material, but hang under the ceiling, in the middle)
    const archiveColumns = meshes.find((m) => (m.material as THREE.Material).name === "archives-wall" && Math.abs(position(m, 0).y - HEIGHT / 2) < 0.01);
    expect(archiveColumns).toBeDefined();
    const [left, right] = [position(archiveColumns!, 0), position(archiveColumns!, 1)];
    expect(left.x).toBeCloseTo(-(HALF_WIDTH - 0.25));
    expect(right.x).toBeCloseTo(HALF_WIDTH - 0.25);
    expect(left.y).toBeCloseTo(HEIGHT / 2);
    expect(left.z).toBe(right.z);
    // the observatory's slim columns carry a lit strip in the accent colour
    const strips = meshes.filter((m) => (m.material as THREE.Material).type === "MeshBasicMaterial" && Math.abs(position(m, 0).x) > 4);
    expect(strips).toHaveLength(1);
    expect(strips[0]!.count).toBe(meshes.find((m) => (m.material as THREE.Material).name === "observatoire-trim" && Math.abs(position(m, 0).x) > 4)!.count);
  });

  it("has no gateway when only the archives are shown, and closes both ends", async () => {
    expect(PAST.threshold).toBeNull();
    const both = await ReactThreeTestRenderer.create(<Architecture layout={BOTH} accent="#7cf" />);
    const withGateway = both.scene.findAll(() => true).length;
    await both.unmount();

    view = await ReactThreeTestRenderer.create(<Architecture layout={PAST} accent="#7cf" />);
    expect(new Set(PAST.segments.map((s) => s.wing))).toEqual(new Set(["archives"]));
    expect(view.scene.findAll(() => true).length).toBeLessThan(withGateway);
    expect(instanced(view).every((m) => (m.material as THREE.Material).name !== "observatoire-trim")).toBe(true);
  });

  it("gives its geometries back to the GPU when it leaves", async () => {
    const dispose = vi.spyOn(THREE.BufferGeometry.prototype, "dispose");
    const v = await ReactThreeTestRenderer.create(<Architecture layout={BOTH} accent="#7cf" />);
    await v.unmount();
    expect(dispose.mock.calls.length).toBeGreaterThan(5);
  });

  it("draws nothing for an empty museum", async () => {
    view = await ReactThreeTestRenderer.create(<Architecture layout={museumLayout([])} accent="#7cf" />);
    expect(view.scene.children).toHaveLength(0);
  });
});
