// Download a CC0 Poly Haven model (1k textures), optimize it for the web and credit it.
// Usage: node scripts/fetch-polyhaven.mjs <asset_id> <public/models/…/out.glb> [budget MB, default 2] [used for]
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";

const [id, output, budget = "2", usedFor = ""] = process.argv.slice(2);
if (!id || !output) {
  console.error("Usage: node scripts/fetch-polyhaven.mjs <asset_id> <out.glb> [budget MB] [used for]");
  process.exit(1);
}
const UA = { "User-Agent": "musee-du-futur-build" };
const json = async (url) => (await fetch(url, { headers: UA })).json();

const [files, info] = await Promise.all([json(`https://api.polyhaven.com/files/${id}`), json(`https://api.polyhaven.com/info/${id}`)]);
const gltf = files.gltf?.["1k"]?.gltf;
if (!gltf) throw new Error(`${id}: no 1k glTF`);

const work = mkdtempSync(join(tmpdir(), "polyhaven-"));
try {
  const input = join(work, `${id}.gltf`);
  writeFileSync(input, Buffer.from(await (await fetch(gltf.url, { headers: UA })).arrayBuffer()));
  for (const [rel, f] of Object.entries(gltf.include ?? {})) {
    const path = join(work, rel);
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, Buffer.from(await (await fetch(f.url, { headers: UA })).arrayBuffer()));
  }
  mkdirSync(dirname(output), { recursive: true });
  execFileSync("npx", ["gltf-transform", "optimize", input, output, "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", process.env.TEXTURE_SIZE ?? "512"], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });
} finally {
  rmSync(work, { recursive: true, force: true });
}

const mb = statSync(output).size / 1024 / 1024;
console.log(`${mb <= Number(budget) ? "✓" : `⚠ over the ${budget} MB budget:`} ${output} = ${mb.toFixed(2)} MB`);

const creditsPath = "src/data/credits.json";
const credits = JSON.parse(readFileSync(creditsPath, "utf8"));
const file = "/" + output.replaceAll("\\", "/").replace(/^public\//, "");
const entry = {
  kind: "model",
  title: info.name ?? id,
  author: Object.keys(info.authors ?? {}).join(", ") || "Poly Haven",
  source: "Poly Haven",
  license: "CC0",
  url: `https://polyhaven.com/a/${id}`,
  file,
  usedFor,
};
const i = credits.findIndex((c) => c.file === file);
if (i >= 0) credits[i] = entry;
else credits.push(entry);
writeFileSync(creditsPath, JSON.stringify(credits, null, 2) + "\n");
console.log(`credited: ${entry.title} by ${entry.author}`);
