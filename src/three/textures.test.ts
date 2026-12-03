import { act, renderHook, waitFor } from "@testing-library/react";
import * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import { getHaloTexture } from "./halo";
import { createMemoryMaterial, loadTexture, setMemoryMap, useImageTexture } from "./memoryMaterial";

/** TextureLoader that answers instantly: URLs containing "missing" fail, the rest load. */
function fakeLoader() {
  return vi.spyOn(THREE.TextureLoader.prototype, "load").mockImplementation((url, onLoad, _progress, onError) => {
    if (url.includes("missing")) onError?.(new Error("404"));
    else onLoad?.(new THREE.Texture());
    return new THREE.Texture();
  });
}

describe("getHaloTexture", () => {
  it("draws a radial glow once and reuses it", () => {
    const gradient = { addColorStop: vi.fn() };
    const ctx = { createRadialGradient: vi.fn(() => gradient), fillRect: vi.fn(), fillStyle: "" };
    vi.spyOn(HTMLCanvasElement.prototype, "getContext").mockReturnValue(ctx as unknown as CanvasRenderingContext2D);

    const texture = getHaloTexture();
    expect(texture).toBeInstanceOf(THREE.CanvasTexture);
    expect(gradient.addColorStop).toHaveBeenCalledTimes(3);
    expect(ctx.fillRect).toHaveBeenCalledWith(0, 0, 128, 128);
    expect(getHaloTexture()).toBe(texture);
  });
});

describe("createMemoryMaterial", () => {
  it("has calm defaults", () => {
    const { material, uniforms } = createMemoryMaterial();
    expect(material).toBeInstanceOf(THREE.ShaderMaterial);
    expect(material.transparent).toBe(false);
    expect(material.side).toBe(THREE.DoubleSide);
    expect(uniforms.uDisplace.value).toBe(0);
    expect(uniforms.uShade.value).toBe(0);
    expect(uniforms.uTint.value.getHexString()).toBe("334155");
  });

  it("takes relief, shading, tint and transparency options", () => {
    const { material, uniforms } = createMemoryMaterial({ tint: "#ff0000", displace: 0.4, shade: 1, transparent: true });
    expect(material.transparent).toBe(true);
    expect(uniforms.uDisplace.value).toBe(0.4);
    expect(uniforms.uShade.value).toBe(1);
    expect(uniforms.uTint.value.getHexString()).toBe("ff0000");
  });

  it("knows whether an image map is set", () => {
    const { uniforms } = createMemoryMaterial();
    const texture = new THREE.Texture();
    setMemoryMap(uniforms, texture);
    expect(uniforms.uMap.value).toBe(texture);
    expect(uniforms.uHasMap.value).toBe(1);
    setMemoryMap(uniforms, null);
    expect(uniforms.uHasMap.value).toBe(0);
  });
});

describe("loadTexture", () => {
  it("loads an sRGB texture once per URL", async () => {
    const load = fakeLoader();
    const texture = await loadTexture("/media/a.webp");
    expect(texture?.colorSpace).toBe(THREE.SRGBColorSpace);
    expect(texture?.anisotropy).toBe(4);
    expect(await loadTexture("/media/a.webp")).toBe(texture);
    expect(load).toHaveBeenCalledOnce();
  });

  it("resolves null for a missing file", async () => {
    fakeLoader();
    expect(await loadTexture("/media/missing.webp")).toBeNull();
  });
});

describe("useImageTexture", () => {
  it("is null without a URL", () => {
    const { result } = renderHook(() => useImageTexture(undefined));
    expect(result.current).toBeNull();
  });

  it("gives the texture once loaded, and never a stale one after the URL changes", async () => {
    fakeLoader();
    const { result, rerender } = renderHook(({ url }) => useImageTexture(url), { initialProps: { url: "/media/b.webp" } });
    await waitFor(() => expect(result.current).toBeInstanceOf(THREE.Texture));

    rerender({ url: "/media/missing-c.webp" });
    expect(result.current).toBeNull();
    await act(() => loadTexture("/media/missing-c.webp"));
    expect(result.current).toBeNull();
  });
});
