// Download a CC0 ambientCG material as three web-sized WebP maps and credit it.
// Usage: node scripts/fetch-ambientcg.mjs <AssetId> <public/textures/dir> <prefix> [size px, default 512] [used for]
// Writes <prefix>_color.webp, <prefix>_normal.webp (OpenGL), <prefix>_rough.webp.
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { unzipSync } from "fflate";
import sharp from "sharp";

const [id, dir, prefix, sizeArg = "512", usedFor = ""] = process.argv.slice(2);
if (!id || !dir || !prefix) {
  console.error("Usage: node scripts/fetch-ambientcg.mjs <AssetId> <dir> <prefix> [size] [used for]");
  process.exit(1);
}
const size = Number(sizeArg);
const UA = { "User-Agent": "musee-du-futur-build" };

const res = await fetch(`https://ambientcg.com/get?file=${id}_1K-JPG.zip`, { headers: UA });
if (!res.ok) throw new Error(`ambientCG ${id}: HTTP ${res.status}`);
const files = unzipSync(new Uint8Array(await res.arrayBuffer()));
const pick = (suffix) => {
  const name = Object.keys(files).find((f) => f.endsWith(`_${suffix}.jpg`));
  if (!name) throw new Error(`${id}: no ${suffix} map`);
  return Buffer.from(files[name]);
};

mkdirSync(dir, { recursive: true });
const maps = { color: "Color", normal: "NormalGL", rough: "Roughness" };
for (const [out, suffix] of Object.entries(maps)) {
  const file = join(dir, `${prefix}_${out}.webp`);
  // greenskill-ok GS-JS-11: three local image conversions in a one-off download script, no network
  await sharp(pick(suffix)).resize(size, size).webp({ quality: out === "color" ? 82 : 78 }).toFile(file);
  console.log("✓", file);
}

// credit (CC0, but the authors deserve the line)
const creditsPath = "src/data/credits.json";
const credits = JSON.parse(readFileSync(creditsPath, "utf8"));
const file = `/${join(dir, prefix).replaceAll("\\", "/").replace(/^public\//, "")}_*.webp`;
if (!credits.some((c) => c.file === file)) {
  credits.push({
    kind: "texture",
    title: id.replace(/(\D)(\d)/, "$1 $2"),
    author: "ambientCG",
    source: "ambientCG",
    license: "CC0",
    url: `https://ambientcg.com/view?id=${id}`,
    file,
    usedFor: usedFor || `Matériau ${prefix}`,
  });
  writeFileSync(creditsPath, JSON.stringify(credits, null, 2) + "\n");
}
