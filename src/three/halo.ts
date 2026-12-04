import * as THREE from "three";

let haloTexture: THREE.Texture | null = null;
/** Soft radial glow, drawn once on a 2D canvas (no image file to load). */
export function getHaloTexture() {
  if (haloTexture) return haloTexture;
  const c = document.createElement("canvas");
  c.width = c.height = 128;
  const ctx = c.getContext("2d");
  if (ctx) {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, "rgba(255,255,255,1)");
    g.addColorStop(0.25, "rgba(255,255,255,0.45)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  }
  // greenskill-ok GS-3D-05: one texture shared by the whole app, created once
  haloTexture = new THREE.CanvasTexture(c);
  return haloTexture;
}
