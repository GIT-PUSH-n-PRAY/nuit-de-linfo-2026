// Download a downloadable Sketchfab model (CC0 / CC-BY / CC-BY-SA only), optimize it for the web
// and credit its author in src/data/credits.json.
// Usage: node scripts/fetch-sketchfab.mjs <uid> <public/models/…/out.glb> [budget MB, default 2] [used for]
// Needs a Sketchfab API token in .env (api_sketchetch_key, sketchfab_api_key or SKETCHFAB_API_KEY)
// or in the environment. The token is only sent to api.sketchfab.com and never printed.
import { execFileSync } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { unzipSync } from "fflate";

const [uid, output, budget = "2", usedFor = ""] = process.argv.slice(2);
if (!uid || !output) {
  console.error("Usage: node scripts/fetch-sketchfab.mjs <uid> <out.glb> [budget MB] [used for]");
  process.exit(1);
}

function readKey() {
  const names = ["SKETCHFAB_API_KEY", "sketchfab_api_key", "api_sketchetch_key", "api_sketchfab_key"];
  for (const n of names) if (process.env[n]) return process.env[n].trim();
  if (existsSync(".env")) {
    for (const line of readFileSync(".env", "utf8").split(/\r?\n/)) {
      const m = line.match(/^\s*([A-Za-z_]+)\s*=\s*(.+?)\s*$/);
      if (m && names.includes(m[1])) return m[2].replace(/^["']|["']$/g, "");
    }
  }
  throw new Error("No Sketchfab token: add sketchfab_api_key=… to .env");
}

const API = "https://api.sketchfab.com/v3";
const info = await (await fetch(`${API}/models/${uid}`)).json();
const license = info.license?.label ?? "";
if (!/^(CC0|CC Attribution)(-ShareAlike)?$/.test(license) && !/Public Domain/.test(license)) {
  console.error(`✗ ${info.name}: licence "${license}" is not CC0 / CC-BY / CC-BY-SA, skipped.`);
  process.exit(2);
}

const res = await fetch(`${API}/models/${uid}/download`, { headers: { Authorization: `Token ${readKey()}` } });
if (!res.ok) throw new Error(`Sketchfab download ${uid}: HTTP ${res.status}`);
const links = await res.json();
const work = mkdtempSync(join(tmpdir(), "sketchfab-"));
let input;
try {
  if (links.glb?.url) {
    input = join(work, "model.glb");
    writeFileSync(input, Buffer.from(await (await fetch(links.glb.url)).arrayBuffer()));
  } else if (links.gltf?.url) {
    const files = unzipSync(new Uint8Array(await (await fetch(links.gltf.url)).arrayBuffer()));
    for (const [name, data] of Object.entries(files)) {
      if (name.endsWith("/")) continue;
      const path = join(work, name);
      mkdirSync(dirname(path), { recursive: true });
      writeFileSync(path, data);
    }
    const find = (d) => readdirSync(d, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? find(join(d, e.name)) : [join(d, e.name)]));
    input = find(work).find((f) => f.endsWith(".gltf"));
  }
  if (!input) throw new Error(`${uid}: no glTF in the download`);

  mkdirSync(dirname(output), { recursive: true });
  const extra = process.env.SIMPLIFY ? ["--simplify-ratio", process.env.SIMPLIFY, "--simplify-error", "0.004"] : [];
  execFileSync(
    "npx",
    ["gltf-transform", "optimize", input, output, "--compress", "meshopt", "--texture-compress", "webp", "--texture-size", process.env.TEXTURE_SIZE ?? "1024", ...extra],
    { stdio: "inherit", shell: process.platform === "win32" },
  );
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
  title: info.name,
  author: info.user?.displayName ?? info.user?.username ?? "Sketchfab",
  source: "Sketchfab",
  license: license.replace("CC Attribution", "CC BY").replace("-ShareAlike", "-SA"),
  url: info.viewerUrl ?? `https://sketchfab.com/3d-models/${uid}`,
  file,
  usedFor,
};
const i = credits.findIndex((c) => c.file === file);
if (i >= 0) credits[i] = entry;
else credits.push(entry);
writeFileSync(creditsPath, JSON.stringify(credits, null, 2) + "\n");
console.log(`credited: ${entry.title} by ${entry.author} (${entry.license})`);
