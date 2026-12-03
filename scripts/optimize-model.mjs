// Optimize a downloaded .glb / .gltf for the web (meshopt geometry, WebP textures ≤ 1024 px).
// Usage: npm run optimize-model -- <input.glb|gltf> <public/models/…/output.glb> [budget MB, default 2]
// Needs the @gltf-transform/cli dev dependency (npm install).
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";
import { dirname } from "node:path";

const [input, output, budget = "2"] = process.argv.slice(2);
if (!input || !output) {
  console.error("Usage: npm run optimize-model -- <input> <output.glb> [budget MB]");
  process.exit(1);
}
if (!existsSync(input)) {
  console.error(`No ${input}.`);
  process.exit(1);
}
mkdirSync(dirname(output), { recursive: true });

const size = process.env.TEXTURE_SIZE ?? "1024";
execFileSync(
  "npx",
  ["gltf-transform", "optimize", input, output, "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", size],
  { stdio: "inherit", shell: process.platform === "win32" },
);

const mb = statSync(output).size / 1024 / 1024;
console.log(`${mb <= Number(budget) ? "✓" : `⚠ over the ${budget} MB budget:`} ${output} = ${mb.toFixed(2)} MB`);
