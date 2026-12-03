// Optimize the Blender export for the web.
// Usage: npm run optimize-hall -- path/to/hall.glb   (default: ./hall.glb)
// Output: public/models/hall.glb, target < 8 MB. Set TEXTURE_SIZE=512 if it is too big.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, statSync } from "node:fs";

const input = process.argv[2] ?? "hall.glb";
const output = "public/models/hall.glb";
const size = process.env.TEXTURE_SIZE ?? "1024";
if (!existsSync(input)) {
  console.error(`No ${input}. Export the hall from Blender as GLB first.`);
  process.exit(1);
}
mkdirSync("public/models", { recursive: true });

execFileSync(
  "npx",
  ["--yes", "@gltf-transform/cli", "optimize", input, output, "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", size],
  { stdio: "inherit", shell: process.platform === "win32" },
);

const mb = statSync(output).size / 1024 / 1024;
console.log(`${mb < 8 ? "✓" : "⚠ over budget:"} ${output} = ${mb.toFixed(2)} MB`);
