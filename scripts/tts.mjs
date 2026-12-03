// Generate the audio guide: one French mp3 per exhibit, read from its JSON story.
// Usage: npm run tts            (all exhibits)
//        npm run tts -- crispr-2012 webb-2022   (only these)
// Needs edge-tts on PATH:  uv tool install edge-tts
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

const VOICE = process.env.TTS_VOICE ?? "fr-FR-DeniseNeural";
const dir = "src/data/exhibits";
const only = new Set(process.argv.slice(2));
mkdirSync("public/audio", { recursive: true });

for (const file of readdirSync(dir).filter((f) => f.endsWith(".json"))) {
  const { id, title, year, story } = JSON.parse(readFileSync(`${dir}/${file}`, "utf8"));
  if (only.size && !only.has(id)) continue;
  const text = `${title}. ${year}. ${story}`;
  console.log(`→ ${id}`);
  execFileSync("edge-tts", ["--voice", VOICE, "--rate=-5%", "--text", text, "--write-media", `public/audio/${id}.mp3`], {
    stdio: "inherit",
  });
}
console.log("Done. The audio guide picks up /audio/<id>.mp3 automatically.");
