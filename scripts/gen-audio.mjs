// Audio guide with Gemini TTS: a warm French museum-guide voice for every exhibit story.
// Usage: npm run gen:audio                 (all exhibits)
//        npm run gen:audio -- crispr-2012  (only these)
//        TTS_VOICE=Aoede npm run gen:audio (another prebuilt voice)
// Output: public/audio/<id>.mp3 (needs ffmpeg). Falls back to `npm run tts` (edge-tts) if you have no key.
import { mkdirSync, readdirSync, readFileSync } from "node:fs";
import { spawnSync } from "node:child_process";
import { generate, inlinePart, pool } from "./lib/gemini.mjs";

const MODEL = process.env.TTS_MODEL ?? "gemini-3.8-flash-tts";
const VOICE = process.env.TTS_VOICE ?? "Kore";
const dir = "src/data/exhibits";
const only = new Set(process.argv.slice(2));
mkdirSync("public/audio", { recursive: true });

const exhibits = readdirSync(dir)
  .filter((f) => f.endsWith(".json"))
  .map((f) => JSON.parse(readFileSync(`${dir}/${f}`, "utf8")))
  .filter((e) => !only.size || only.has(e.id));

const direction =
  "Tu es la guide du Musée du Futur, revenue de l'an 2046. Lis le texte suivant en français, " +
  "d'une voix chaleureuse, calme et claire, à un rythme posé, comme une guide de musée qui raconte une histoire " +
  "qu'elle a vécue. Marque une courte pause après le titre et après l'année.";

function toMp3(pcm, mimeType, out) {
  const rate = Number(/rate=(\d+)/.exec(mimeType)?.[1] ?? 24000);
  const r = spawnSync(
    "ffmpeg",
    ["-y", "-hide_banner", "-loglevel", "error", "-f", "s16le", "-ar", String(rate), "-ac", "1", "-i", "pipe:0",
      "-af", "loudnorm=I=-18:TP=-1.5", "-c:a", "libmp3lame", "-b:a", "64k", out],
    { input: pcm },
  );
  if (r.status !== 0) throw new Error(`ffmpeg failed for ${out}: ${r.stderr}`);
}

console.log(`Recording ${exhibits.length} audio guide(s) with ${MODEL} (${VOICE})…`);
const errors = await pool(exhibits, 3, async (e) => {
  const json = await generate(MODEL, {
    contents: [{ parts: [{ text: `${direction}\n\n${e.title}. ${e.year}.\n\n${e.story}` }] }],
    generationConfig: {
      responseModalities: ["AUDIO"],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: VOICE } } },
    },
  });
  const { mimeType, data } = inlinePart(json);
  toMp3(data, mimeType, `public/audio/${e.id}.mp3`);
  console.log(`✓ public/audio/${e.id}.mp3`);
});
process.exit(errors.length ? 1 : 0);
