import type * as THREE from "three";
import { describe, expect, it } from "vitest";
import { tiledBox, tiledPlane } from "./tiling";

/** Largest u and v over a range of vertices: how many tiles the texture repeats. */
function uvExtent(g: THREE.BufferGeometry, from = 0, count = Infinity) {
  const uv = g.attributes.uv as THREE.BufferAttribute;
  let u = 0;
  let v = 0;
  for (let i = from; i < Math.min(uv.count, from + count); i++) {
    u = Math.max(u, uv.getX(i));
    v = Math.max(v, uv.getY(i));
  }
  return [u, v];
}

describe("tiled geometry", () => {
  it("repeats a plane's texture once per tile size, in metres", () => {
    expect(uvExtent(tiledPlane(40, 6, 2))).toEqual([20, 3]);
  });

  it.each([
    ["±x (depth × height)", 0, [4, 1.5]],
    ["±y (width × depth)", 2, [5, 4]],
    ["±z (width × height)", 4, [5, 1.5]],
  ])("scales each box face to its real size: %s", (_label, face, expected) => {
    const box = tiledBox(10, 3, 8, 2);
    expect(uvExtent(box, face * 4, 4)).toEqual(expected);
    expect(uvExtent(box, (face + 1) * 4, 4)).toEqual(expected);
  });
});
