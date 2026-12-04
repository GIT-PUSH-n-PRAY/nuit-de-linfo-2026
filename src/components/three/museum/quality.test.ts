import * as THREE from "three";
import { describe, expect, it } from "vitest";
import { flagShadows, RICH, withoutTransmission } from "./quality";

const mesh = (material: THREE.Material = new THREE.MeshStandardMaterial()) => new THREE.Mesh(new THREE.BufferGeometry(), material);

describe("shadow flags", () => {
  it("treats the test browser (fine pointer) as a device that can afford shadows", () => {
    expect(RICH).toBe(true);
  });

  it("lets objects under a 'casts' group cast shadows, and every opaque surface receive them", () => {
    const vitrine = new THREE.Group();
    vitrine.userData.casts = true;
    const glassCase = mesh();
    vitrine.add(new THREE.Group().add(glassCase));
    const wall = mesh();

    flagShadows(glassCase);
    flagShadows(wall);
    expect(glassCase).toMatchObject({ castShadow: true, receiveShadow: true });
    expect(wall).toMatchObject({ castShadow: false, receiveShadow: true });
  });

  it("sets the flags once per mesh", () => {
    const wall = mesh();
    flagShadows(wall);
    wall.receiveShadow = false;
    flagShadows(wall);
    expect(wall.receiveShadow).toBe(false);
  });

  it("leaves transparent and unlit surfaces, and anything that is not a mesh, alone", () => {
    const glass = mesh(new THREE.MeshStandardMaterial({ transparent: true }));
    const sign = mesh(new THREE.MeshBasicMaterial());
    const group = new THREE.Group();
    [glass, sign, group].forEach(flagShadows);
    expect(glass.receiveShadow).toBe(false);
    expect(sign.receiveShadow).toBe(false);
    expect(group.userData.shadowed).toBeUndefined();
  });
});

describe("withoutTransmission", () => {
  it("turns glass-like materials into plain translucency", () => {
    const amber = new THREE.MeshPhysicalMaterial({ transmission: 1, opacity: 1 });
    const frosted = new THREE.MeshPhysicalMaterial({ transmission: 0.5, opacity: 0.5 });
    const root = new THREE.Group().add(mesh(amber), mesh(frosted));

    withoutTransmission(root);
    expect(amber).toMatchObject({ transmission: 0, transparent: true, depthWrite: false });
    expect(amber.opacity).toBeCloseTo(0.55);
    expect(frosted.opacity).toBe(0.5); // already more translucent than the replacement
  });

  it("keeps opaque physical and standard materials as they are", () => {
    const lacquer = new THREE.MeshPhysicalMaterial({ transmission: 0 });
    const stone = new THREE.MeshStandardMaterial();
    withoutTransmission(new THREE.Group().add(mesh(lacquer), mesh(stone), new THREE.Group()));
    expect(lacquer.transparent).toBe(false);
    expect(stone.transparent).toBe(false);
  });
});
