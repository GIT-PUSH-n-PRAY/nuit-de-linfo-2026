import { act, renderHook, type RenderHookResult } from "@testing-library/react";
import { Suspense, type ReactNode } from "react";
import * as THREE from "three";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { Finish } from "../../../design/themes";
import { blocker, loadFinish, urls, useFinish, useTrim, useWallFinish } from "./finishes";

let finishCount = 0;
/** A new finish (map path) for each test: loaded maps are cached for the whole session. */
const finish = (over: Partial<Finish> = {}): Finish => ({ map: `/tex/test-${++finishCount}`, color: "#ccbbaa", tile: 2, ...over });

const decode = vi.fn(() => Promise.resolve());
beforeEach(() => {
  vi.spyOn(THREE.TextureLoader.prototype, "loadAsync").mockImplementation(async (url: string) => {
    const tex = new THREE.Texture({ decode } as unknown as HTMLImageElement);
    tex.name = url;
    return tex;
  });
});
afterEach(() => decode.mockClear());

const suspense = ({ children }: { children: ReactNode }) => <Suspense fallback={null}>{children}</Suspense>;

/** Renders a hook that suspends on a finish's maps, and lets React retry once they are loaded. */
async function renderWithMaps<T>(hook: () => T, f: Finish) {
  let view!: RenderHookResult<T, unknown>;
  await act(async () => {
    view = renderHook(hook, { wrapper: suspense });
    await loadFinish(f);
  });
  return view;
}

describe("finishes", () => {
  it("names the colour, normal and roughness maps of a finish", () => {
    expect(urls(finish({ map: "/tex/oak" }))).toEqual({
      map: "/tex/oak_color.webp",
      normalMap: "/tex/oak_normal.webp",
      roughnessMap: "/tex/oak_rough.webp",
    });
  });

  it("loads the three maps once, decoded, and shares them", async () => {
    const oak = finish();
    const first = loadFinish(oak);
    expect(loadFinish(oak)).toBe(first);
    const maps = await first;
    expect(Object.keys(maps).sort()).toEqual(["map", "normalMap", "roughnessMap"]);
    expect(maps.map.name).toBe(`${oak.map}_color.webp`);
    expect(decode).toHaveBeenCalledTimes(3);
    expect(THREE.TextureLoader.prototype.loadAsync).toHaveBeenCalledTimes(3);
  });

  it("makes a tiling PBR material from a finish, colour map in sRGB, once per finish", async () => {
    const plaster = finish({ roughness: 0.4, metalness: 0.1, normalScale: 2 });
    const { result, rerender, unmount } = await renderWithMaps(() => useFinish(plaster), plaster);
    const material = result.current;
    expect(material).toMatchObject({ roughness: 0.4, metalness: 0.1, side: THREE.FrontSide, envMapIntensity: 0.2 });
    expect(material.normalScale.x).toBe(2);
    expect(material.map!.wrapS).toBe(THREE.RepeatWrapping);
    expect(material.map!.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(material.normalMap!.colorSpace).toBe(THREE.NoColorSpace);

    rerender();
    expect(result.current).toBe(material);
    const dispose = vi.spyOn(material, "dispose");
    unmount();
    expect(dispose).toHaveBeenCalled();
  });

  it("uses only the relief of a tinted finish, and the defaults when none are given", async () => {
    const felt = finish({ reliefOnly: true });
    const { result } = await renderWithMaps(() => useFinish(felt, { side: THREE.DoubleSide, envMapIntensity: 1 }), felt);
    expect(result.current.map).toBeNull();
    expect(result.current.normalMap).not.toBeNull();
    expect(result.current).toMatchObject({ roughness: 1, metalness: 0, side: THREE.DoubleSide, envMapIntensity: 1 });
  });

  it("never makes a wall glossy", async () => {
    const darkGlass = finish({ roughness: 0.1 });
    const { result } = await renderWithMaps(() => useWallFinish(darkGlass), darkGlass);
    expect(result.current.roughness).toBe(0.65);
    expect(result.current.roughnessMap).toBeNull();

    const matt = finish({ roughness: 0.9 });
    const wall = await renderWithMaps(() => useWallFinish(matt), matt);
    expect(wall.result.current.roughness).toBe(0.9);
  });

  it("makes a plain metal for trims, disposed with the component", () => {
    const { result, unmount } = renderHook(() => useTrim({ color: "#b08d57", metalness: 1, roughness: 0.3 }));
    expect(result.current).toMatchObject({ metalness: 1, roughness: 0.3, envMapIntensity: 1 });
    const dispose = vi.spyOn(result.current, "dispose");
    unmount();
    expect(dispose).toHaveBeenCalled();
  });

  it("stops clicks and hovers from going through a wall", () => {
    for (const handler of Object.values(blocker)) {
      const e = { stopPropagation: vi.fn() };
      handler(e);
      expect(e.stopPropagation).toHaveBeenCalled();
    }
  });
});
