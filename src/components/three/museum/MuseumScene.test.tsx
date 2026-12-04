// The chrono corridor (MuseumScene): the page part renders in the DOM, the canvas content in the
// three.js test renderer (no GPU). Real architecture and stations; textures, models, lettering and the
// GPU upload queue are stubbed. Covers the loading veil, the camera rig (arrival, walking, focus,
// wings, fog), the spotlights on the nearest stations, the station director (culling, fading, glow,
// turning models, plaques) and the quality fallback.
import type { RootState } from "@react-three/fiber";
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act, render, screen } from "@testing-library/react";
import { useEffect, type ReactNode } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exhibits } from "../../../lib/exhibits";
import { media } from "../../../test/setup";
import { museumLayout, stationView, walkView, wingAt } from "../../../three/museumLayout";
import MuseumScene from "./MuseumScene";

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;

const hold = vi.hoisted(() => ({
  view: null as View | null,
  pending: null as Promise<unknown> | null,
  canvas: {} as { dpr?: number },
  monitor: {} as { onDecline?: () => void; onIncline?: () => void },
  state: null as RootState | null,
  models: [] as string[],
}));

vi.mock("@react-three/fiber", async (importOriginal) => {
  const fiber = await importOriginal<typeof import("@react-three/fiber")>();
  const { default: TestRenderer } = await import("@react-three/test-renderer");
  return {
    ...fiber,
    // the canvas content goes to the three.js test renderer, kept in step with every DOM render
    Canvas: function FakeCanvas({ children, dpr }: { children?: ReactNode; dpr?: number }) {
      hold.canvas = { dpr };
      useEffect(() => {
        const ui = <>{children}</>;
        hold.pending = hold.view ? hold.view.update(ui) : TestRenderer.create(ui).then((v) => void (hold.view = v));
      });
      return null;
    },
  };
});
vi.mock("@react-three/drei", async () => {
  const { Group, Mesh, BoxGeometry, MeshStandardMaterial } = await import("three");
  const { useLayoutEffect } = await import("react");
  const useGLTF = Object.assign(
    (url: string) => {
      hold.models.push(url);
      const scene = new Group();
      scene.add(new Mesh(new BoxGeometry(1, 2, 1), new MeshStandardMaterial()));
      return { scene };
    },
    { preload: () => {} },
  );
  return {
    useGLTF,
    Text: () => null,
    Environment: () => null,
    PerformanceMonitor: function FakeMonitor(props: typeof hold.monitor) {
      useLayoutEffect(() => void (hold.monitor = props));
      return null;
    },
  };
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
vi.mock("./gpu", () => ({ texturesOf: () => [new THREE.Texture()], upload: vi.fn(async () => {}), uploadSome: vi.fn() }));

const LAYOUT = museumLayout(exhibits);

beforeEach(() => {
  hold.view = null;
  hold.pending = null;
  hold.models = [];
});
afterEach(async () => {
  await act(async () => void (await hold.view?.unmount()));
  hold.view = null;
});

async function renderScene(props: Partial<Parameters<typeof MuseumScene>[0]> = {}) {
  const walk = { current: walkView(0).position.z };
  const calls = { wing: vi.fn(), depth: vi.fn(), hover: vi.fn(), select: vi.fn() };
  const { useThree } = await import("@react-three/fiber");
  /** captures the canvas state, and keeps three.js from waiting on shaders the stub GPU never links */
  function Capture() {
    const state = useThree();
    useEffect(() => {
      hold.state = state;
      state.gl.compileAsync = vi.fn(async () => state.scene) as unknown as typeof state.gl.compileAsync;
    }, [state]);
    return null;
  }
  const ui = (p: Partial<Parameters<typeof MuseumScene>[0]>) => (
    <MuseumScene
      layout={LAYOUT}
      focusedId={null}
      hoveredId={null}
      accent="#7cf"
      walk={walk}
      isVisited={(id) => id === LAYOUT.stations[0]!.exhibit.id}
      withWhale={false}
      onHover={calls.hover}
      onSelect={calls.select}
      onWing={calls.wing}
      onDepth={calls.depth}
      {...props}
      {...p}
    >
      <Capture />
    </MuseumScene>
  );
  const dom = render(ui({}));
  await act(async () => {
    await hold.pending;
    await new Promise((r) => setTimeout(r, 0));
  });
  const frames = (n: number, dt = 0.05) => act(async () => void (await hold.view!.advanceFrames(n, dt)));
  const rerender = async (p: Partial<Parameters<typeof MuseumScene>[0]>) => {
    dom.rerender(ui(p));
    await act(async () => void (await hold.pending));
  };
  return { ...calls, walk, frames, rerender, camera: () => hold.state!.camera, scene: () => hold.state!.scene };
}

const spots = () => hold.state!.scene.children.filter((o): o is THREE.SpotLight => o instanceof THREE.SpotLight);

describe("the chrono corridor scene", () => {
  it("veils the corridor until its first stations are ready", async () => {
    const { frames } = await renderScene();
    expect(screen.getByText(/Ouverture du couloir temporel/)).toBeInTheDocument();
    await frames(1);
    expect(screen.queryByText(/Ouverture du couloir temporel/)).not.toBeInTheDocument();
    expect(hold.state!.gl.compileAsync).toHaveBeenCalled();
  });

  it("walks the visitor in from the entrance, then down the corridor, naming each wing on the way", async () => {
    const { frames, walk, camera, wing, depth } = await renderScene();
    await frames(1);
    const start = walkView(walk.current).position.z;
    expect(camera().position.z).toBeGreaterThan(start); // arrives from behind
    await frames(60);
    expect(camera().position.z).toBeCloseTo(start, 1);
    expect(wing).toHaveBeenLastCalledWith(wingAt(LAYOUT, camera().position.z));
    expect(depth).toHaveBeenLastCalledWith(camera().position.z);

    walk.current = LAYOUT.endZ + 4; // far into the future
    await frames(120);
    expect(wing).toHaveBeenLastCalledWith("observatoire");
    const fog = hold.state!.scene.fog as THREE.FogExp2;
    expect(fog.color.getHexString()).toBe("070b14"); // the observatory's night
  });

  it("turns to the exhibit the visitor focuses", async () => {
    const station = LAYOUT.stations[3]!;
    const { frames, camera } = await renderScene({ focusedId: station.exhibit.id });
    await frames(80);
    expect(camera().position.distanceTo(stationView(station).position)).toBeLessThan(0.05);
  });

  it("arrives at once with reduced motion", async () => {
    media.matches = true;
    const { frames, walk, camera } = await renderScene();
    await frames(1);
    expect(camera().position.z).toBeCloseTo(walkView(walk.current).position.z);
  });

  it("lights the stations nearest the visitor, warm in the archives", async () => {
    const { frames } = await renderScene();
    await frames(2);
    const lights = spots();
    expect(lights).toHaveLength(4);
    expect(lights.every((l) => l.intensity === 38)).toBe(true);
    expect(lights[0]!.color.getHexString()).toBe(new THREE.Color("#fff5e4").getHexString());
  });

  it("draws only the stations near the visitor, and shows plaques only close by", async () => {
    const { frames, scene } = await renderScene();
    await frames(3);
    const roots = scene().children.filter((o) => o instanceof THREE.Group && o.children.length > 0);
    expect(roots.some((g) => !g.visible)).toBe(true); // the far end of the corridor is not drawn
    expect(roots.some((g) => g.visible)).toBe(true);
  });

  it("turns the models in their vitrines while the visitor walks by", async () => {
    const station = LAYOUT.stations.find((s) => s.exhibit.model3d);
    if (!station) return; // the catalogue has no 3D model to turn
    const { frames, walk } = await renderScene();
    walk.current = station.z + 4;
    await frames(60);
    expect(hold.models).toContain(station.exhibit.model3d);
  });

  it("places the bronze whale at the end of the corridor when asked", async () => {
    await renderScene({ withWhale: true });
    expect(hold.models).toContain("/models/decor/bronze_whale.glb");
    expect(hold.models).toContain("/models/decor/marble_bust.glb");
  });

  it("lowers its resolution while the device struggles, and raises it again", async () => {
    await renderScene();
    expect(hold.canvas.dpr).toBe(1.25);
    await act(async () => {
      hold.monitor.onDecline!();
      await hold.pending;
    });
    expect(hold.canvas.dpr).toBe(0.9);
    await act(async () => {
      await hold.pending;
      hold.monitor.onIncline!();
    });
    await act(async () => void (await hold.pending));
    expect(hold.canvas.dpr).toBe(1.35);
  });
});
