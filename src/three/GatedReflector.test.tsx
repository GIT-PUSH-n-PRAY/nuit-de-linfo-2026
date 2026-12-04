// The mirror floors' material (GatedReflector), rendered by the three.js test renderer (no GPU),
// with the shared reflection stubbed (sharedReflection.test.ts checks it): mirrors on the same plane
// and settings share one reflection, drawn once per frame by its first member; each mirror maps it
// through its own world matrix at draw time; leaving frees its share; blur and depth set the
// shader's defines.
import ReactThreeTestRenderer from "@react-three/test-renderer";
import { act } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GatedReflector } from "./GatedReflector";

const shared = vi.hoisted(() => ({
  acquired: [] as { key: string; release: ReturnType<typeof vi.fn>; reflection: Record<string, unknown> & { members: Set<THREE.Object3D> } }[],
}));
vi.mock("./sharedReflection", async () => {
  const THREE = await import("three");
  const { vi } = await import("vitest");
  const byKey = new Map<string, (typeof shared.acquired)[number]["reflection"]>();
  return {
    acquireReflection: (_gl: unknown, key: string) => {
      let reflection = byKey.get(key);
      if (!reflection) {
        const depth = new THREE.DepthTexture(1, 1);
        reflection = {
          fbo1: { texture: new THREE.Texture(), depthTexture: depth },
          fbo2: { texture: new THREE.Texture() },
          members: new Set<THREE.Object3D>(),
          base: new THREE.Matrix4().makeScale(2, 2, 2),
          update: vi.fn(),
        };
        byKey.set(key, reflection);
      }
      const handle = { key, release: vi.fn(), reflection };
      shared.acquired.push(handle);
      return handle;
    },
  };
});

type View = Awaited<ReturnType<typeof ReactThreeTestRenderer.create>>;
let view: View | null = null;
beforeEach(() => {
  shared.acquired.length = 0;
});
afterEach(async () => {
  await view?.unmount();
  view = null;
});

function Floor({ x = 0, resolution = 256, blur, depthScale }: { x?: number; resolution?: number; blur?: [number, number] | number; depthScale?: number }) {
  return (
    <mesh position={[x, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[4, 4]} />
      <GatedReflector resolution={resolution} blur={blur} depthScale={depthScale} mirror={0.5} />
    </mesh>
  );
}

const floors = () => view!.scene.children.map((n) => n.instance as THREE.Mesh);
type Mirror = THREE.Material & { textureMatrix: THREE.Matrix4; defines: Record<string, string> };

describe("the mirror floors", () => {
  it("share one reflection between mirrors on the same plane, drawn once per frame by the first", async () => {
    view = await ReactThreeTestRenderer.create(
      <>
        <Floor />
        <Floor x={5} />
      </>,
    );
    const [a, b] = floors();
    const [h1, h2] = shared.acquired;
    expect(h1!.reflection).toBe(h2!.reflection);
    const update = h1!.reflection.update as ReturnType<typeof vi.fn>;
    await act(async () => void (await view!.advanceFrames(3, 1 / 60)));
    expect([...h1!.reflection.members]).toEqual([a, b]);
    expect(update).toHaveBeenCalledTimes(3); // not 6
  });

  it("maps the reflection through each mirror's own place, at draw time", async () => {
    view = await ReactThreeTestRenderer.create(<Floor x={5} />);
    await act(async () => void (await view!.advanceFrames(1, 1 / 60)));
    const [floor] = floors();
    floor!.updateMatrixWorld(true);
    floor!.onBeforeRender(null as never, null as never, null as never, null as never, null as never, null as never);
    const expected = (shared.acquired[0]!.reflection.base as THREE.Matrix4).clone().multiply(floor!.matrixWorld);
    expect((floor!.material as Mirror).textureMatrix.equals(expected)).toBe(true);
  });

  it("keeps different settings apart, and frees its share when it leaves", async () => {
    view = await ReactThreeTestRenderer.create(
      <>
        <Floor />
        <Floor x={5} resolution={512} />
      </>,
    );
    await act(async () => void (await view!.advanceFrames(1, 1 / 60)));
    const [h1, h2] = shared.acquired;
    expect(h1!.reflection).not.toBe(h2!.reflection);
    expect(h1!.reflection.members.size).toBe(1);
    await view.unmount();
    view = null;
    expect(h1!.release).toHaveBeenCalled();
    expect(h2!.release).toHaveBeenCalled();
    expect(h1!.reflection.members.size).toBe(0);
  });

  it("turns on blur and depth in the shader only when asked", async () => {
    view = await ReactThreeTestRenderer.create(
      <>
        <Floor blur={[300, 100]} depthScale={1.2} />
        <Floor x={5} blur={0} />
      </>,
    );
    const [blurred, plain] = floors().map((m) => m.material as Mirror);
    expect(blurred!.defines.USE_BLUR).toBe("");
    expect(blurred!.defines.USE_DEPTH).toBe("");
    expect(plain!.defines.USE_BLUR).toBeUndefined();
    expect(plain!.defines.USE_DEPTH).toBeUndefined();
  });

});
