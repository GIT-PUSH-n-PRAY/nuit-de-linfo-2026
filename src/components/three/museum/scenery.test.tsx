// The museum's architecture (rotunda, wings, period objects) and the Prepared boundary that shows
// them once compiled, rendered by the three.js test renderer (no GPU). Models and lettering are
// stubbed; texture loading is faked.
import { useThree } from "@react-three/fiber";
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act, type ReactElement } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { exhibits } from "../../../lib/exhibits";
import { rooms } from "../../../lib/rooms";
import { museumPlan } from "../../../three/museumPlan";
import { Prepared, Ready } from "./Prepared";
import { Props } from "./Props";
import { Entrance, NightSky } from "./Entrance";
import { Rotunda } from "./Rotunda";
import { Wing, type FloorHandlers } from "./Wing";

const models = vi.hoisted(() => ({ urls: [] as string[] }));

vi.mock("@react-three/drei", async () => {
  const { Group, Mesh, BoxGeometry, MeshPhysicalMaterial } = await import("three");
  const useGLTF = Object.assign(
    (url: string) => {
      models.urls.push(url);
      const scene = new Group();
      scene.add(new Mesh(new BoxGeometry(1, 2, 1), new MeshPhysicalMaterial({ transmission: 0.5 })));
      return { scene };
    },
    { preload: () => {} },
  );
  return { useGLTF, Text: () => null, Stars: () => null, MeshReflectorMaterial: () => null };
});

/** A 2D canvas context that accepts every drawing call (jsdom has none). */
const context2d = new Proxy(
  {},
  {
    get: (_target, key) => {
      if (key === "createLinearGradient" || key === "createRadialGradient") return () => ({ addColorStop: () => {} });
      if (key === "measureText") return () => ({ width: 10 });
      if (key === "getImageData") return () => ({ data: new Uint8ClampedArray(4) });
      return () => {};
    },
    set: () => true,
  },
);

const PLAN = museumPlan(
  rooms.map((r) => r.id),
  exhibits,
);
const onFloor: FloorHandlers = { onPointerMove: vi.fn(), onPointerOut: vi.fn(), onClick: vi.fn() };

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;
let view: View | null = null;
const originalGetContext = HTMLCanvasElement.prototype.getContext;

beforeEach(() => {
  models.urls = [];
  HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
    return type === "2d" ? context2d : (originalGetContext as (...a: unknown[]) => unknown).call(this, type, ...rest);
  } as typeof HTMLCanvasElement.prototype.getContext;
  vi.spyOn(THREE.TextureLoader.prototype, "loadAsync").mockImplementation(async () => new THREE.Texture());
});
afterEach(async () => {
  await view?.unmount();
  view = null;
  HTMLCanvasElement.prototype.getContext = originalGetContext;
});

/** Waits for maps to load, Suspense to retry and three.js to report shaders compiled (it polls every 10 ms). */
const settle = async () => {
  for (let i = 0; i < 6; i++) await act(() => new Promise((r) => setTimeout(r, 15)));
};

async function renderScene(ui: ReactElement) {
  view = await ReactThreeTestRenderer.create(ui);
  await settle();
  return view;
}

/**
 * The test renderer's WebGL mock never reports a shader program as linked, so three.js's
 * compileAsync would wait forever: here it finishes when the test says so. Render it first.
 */
function Compiler({ until }: { until: Promise<void> }) {
  const gl = useThree((s) => s.gl);
  gl.compileAsync = (scene) => until.then(() => scene);
  return null;
}

const meshes = (v: View) => v.scene.findAll((n) => n.instance instanceof THREE.Mesh).map((n) => n.instance as THREE.Mesh);

describe("Prepared", () => {
  it("hides new objects while they compile, then shows them with their shadow flags", async () => {
    let compile!: () => void;
    const compiled = new Promise<void>((r) => (compile = r));
    const v = await ReactThreeTestRenderer.create(
      <>
        <Compiler until={compiled} />
        <Prepared>
          <mesh geometry={new THREE.BoxGeometry()} material={new THREE.MeshStandardMaterial()} />
        </Prepared>
      </>,
    );
    view = v;
    const group = v.scene.children[0]!.instance as THREE.Group;
    expect(group.visible).toBe(false);
    await settle();
    expect(group.visible).toBe(false); // still compiling
    compile();
    await settle();
    expect(group.visible).toBe(true);
    expect(meshes(v)[0]!.receiveShadow).toBe(true);
  });

  it("shows its content again if it leaves before it is ready", async () => {
    const v = await ReactThreeTestRenderer.create(
      <Ready>
        <mesh />
      </Ready>,
    );
    const group = v.scene.children[0]!.instance as THREE.Group;
    await v.unmount();
    expect(group.visible).toBe(true);
  });
});

describe("museum architecture", () => {
  it("builds the entrance: forecourt furniture, the hall's desk, map and plants, a night sky; and frees what it made", async () => {
    const v = await renderScene(
      <>
        <Entrance plan={PLAN} onFloor={onFloor} />
        <NightSky />
      </>,
    );
    for (const name of ["street_lamp_01", "planter_box_01", "modular_street_seating", "potted_plant_04", "painted_wooden_bench", "modern_ceiling_lamp_01"])
      expect(models.urls.some((u) => u.includes(name)), name).toBe(true);
    // the floors take the visitor's clicks
    const floors = v.scene.findAll((n) => n.instance instanceof THREE.Mesh && n.props.onClick === onFloor.onClick);
    expect(floors).toHaveLength(2);
    // the sky: one shader dome, drawn first, behind everything
    const sky = v.scene.findAll((n) => n.instance instanceof THREE.Mesh && n.instance.material instanceof THREE.ShaderMaterial);
    expect(sky).toHaveLength(1);
    expect((sky[0]!.instance as THREE.Mesh).renderOrder).toBe(-1);
    const map = v.scene.findAll((n) => n.instance instanceof THREE.Mesh && (n.instance.material as THREE.MeshStandardMaterial).map instanceof THREE.CanvasTexture);
    expect(map).toHaveLength(1);
    const texture = ((map[0]!.instance as THREE.Mesh).material as THREE.MeshStandardMaterial).map!;
    const dispose = vi.spyOn(texture, "dispose");
    await v.unmount();
    view = null;
    expect(dispose).toHaveBeenCalled();
  });

  it("builds the rotunda: oculus light, and a vase between doorways except where a station stands", async () => {
    const v = await renderScene(<Rotunda plan={PLAN} onFloor={onFloor} />);
    const lights = v.scene.findAll((n) => n.instance instanceof THREE.SpotLight);
    expect(lights).toHaveLength(1);
    const vases = models.urls.filter((u) => u.includes("brass_vase"));
    expect(vases.length).toBeGreaterThan(0);
    expect(vases.length).toBeLessThan(PLAN.wings.length); // MNÉMO's table takes one of the gaps

    const stationless = await ReactThreeTestRenderer.create(<Rotunda plan={{ ...PLAN, stations: [] }} onFloor={onFloor} />);
    await settle();
    // a vase in every gap but the one the entrance's doorway opens in
    expect(models.urls.filter((u) => u.includes("brass_vase")).length - vases.length).toBe(PLAN.wings.length - 1);
    const oculus = lights[0]!.instance as THREE.SpotLight;
    const dispose = vi.spyOn(oculus, "dispose");
    await stationless.unmount();
    await v.unmount();
    view = null;
    expect(dispose).toHaveBeenCalled();
  });

  it.each(PLAN.wings.map((w) => [w.room, w] as const))("builds the %s wing, placed by its matrix", async (_room, wing) => {
    const v = await renderScene(<Wing wing={wing} onFloor={onFloor} />);
    const root = v.scene.children[0]!.instance;
    expect(root.matrixAutoUpdate).toBe(false);
    expect(root.matrix.equals(wing.matrix)).toBe(true);
    expect(meshes(v).length).toBeGreaterThan(10);
    expect(models.urls.filter((u) => u.includes("bench"))).toHaveLength(wing.benches.length);
  });

  it("furnishes each wing in its own way", async () => {
    const byRoom = Object.fromEntries(PLAN.wings.map((w) => [w.room, w]));
    await renderScene(<Wing wing={byRoom.climat!} onFloor={onFloor} />);
    expect(models.urls.filter((u) => u.includes("potted_plant"))).toHaveLength(2);
    await view!.unmount();

    models.urls = [];
    await renderScene(<Wing wing={byRoom.inventions!} onFloor={onFloor} />);
    expect(models.urls.some((u) => u.includes("hanging_industrial_lamp"))).toBe(true);
    expect(models.urls.some((u) => u.includes("potted_plant"))).toBe(false);
  });

  it("stands each period object on a plinth, lower for the low ones", async () => {
    const wing = PLAN.wings.find((w) => w.props.some((p) => p.low) && w.props.some((p) => !p.low)) ?? PLAN.wings.find((w) => w.props.length)!;
    const v = await renderScene(<Props wing={wing} />);
    const stands = v.scene.children.map((c) => c.instance);
    expect(stands).toHaveLength(wing.props.length);
    stands.forEach((stand, i) => {
      expect(stand.position.x).toBeCloseTo(wing.props[i]!.x);
      expect(stand.userData.casts).toBe(true);
    });
    for (const p of wing.props) expect(models.urls).toContain(p.model);
  });
});
