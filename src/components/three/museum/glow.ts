import * as THREE from "three";

/** A colour pushed above 1, so that the bloom pass makes it glow. */
export const glow = (c: string, k = 2) => new THREE.Color(c).multiplyScalar(k);

/** height of the timeline rail that runs along both walls of a wing */
export const RAIL_Y = 5.05;
