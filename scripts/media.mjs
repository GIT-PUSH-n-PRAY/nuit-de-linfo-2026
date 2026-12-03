// Convert raw generated media (Dreamina, Gemini…) into web-ready files.
// Put raw files in raw/ named after the exhibit id, then:  npm run media
//
//   raw/<id>.png|jpg|webp   → public/media/<id>.webp (1600 px, ≤ 300 KB)
//   raw/<id>.mp4|mov|webm   → public/media/<id>.mp4 (H.264 1280 px, no audio) + <id>-poster.jpg
//   raw/orbit/<id>.mp4      → public/media/frames/<id>/frame_001.webp… (24 frames, ≤ 40 KB each)
//                             and "orbitFrames": 24 written into src/data/exhibits/<id>.json,
//                             which turns on the 360° turntable on the exhibit page.
// Needs ffmpeg and ffprobe on PATH.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { extname, basename } from "node:path";

const RAW = "raw";
const OUT = "public/media";
const FRAMES = 24;
if (!existsSync(RAW)) {
  console.error(`Put raw images/videos in ./${RAW}/ first.`);
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });

const ff = (args) => execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: "inherit" });
const kb = (f) => Math.round(statSync(f).size / 1024);
const duration = (f) =>
  Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).toString().trim());

for (const file of readdirSync(RAW)) {
  const ext = extname(file).toLowerCase();
  const id = basename(file, ext);
  const src = `${RAW}/${file}`;

  if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) {
    const out = `${OUT}/${id}.webp`;
    ff(["-i", src, "-vf", "scale='min(1600,iw)':-2", "-c:v", "libwebp", "-quality", "78", out]);
    const size = kb(out);
    console.log(`${size > 300 ? "⚠" : "✓"} ${out} (${size} KB)`);
  } else if ([".mp4", ".mov", ".webm"].includes(ext)) {
    const out = `${OUT}/${id}.mp4`;
    ff(["-i", src, "-vf", "scale=1280:-2", "-c:v", "libx264", "-crf", "28", "-preset", "veryfast", "-pix_fmt", "yuv420p", "-movflags", "+faststart", "-an", out]);
    ff(["-i", out, "-frames:v", "1", "-q:v", "3", `${OUT}/${id}-poster.jpg`]);
    const size = kb(out);
    console.log(`${size > 3072 ? "⚠" : "✓"} ${out} (${size} KB) + poster`);
    if (!existsSync(`${OUT}/${id}.vtt`)) console.log(`  ⚠ missing subtitles: write ${OUT}/${id}.vtt`);
  }
}

// Orbit videos → frame sequences for the 360° turntable
const ORBIT = `${RAW}/orbit`;
if (existsSync(ORBIT)) {
  for (const file of readdirSync(ORBIT)) {
    const ext = extname(file).toLowerCase();
    if (![".mp4", ".mov", ".webm"].includes(ext)) continue;
    const id = basename(file, ext);
    const json = `src/data/exhibits/${id}.json`;
    if (!existsSync(json)) {
      console.log(`⚠ ${file}: no exhibit named ${id}, skipped`);
      continue;
    }
    const dir = `${OUT}/frames/${id}`;
    rmSync(dir, { recursive: true, force: true });
    mkdirSync(dir, { recursive: true });
    // evenly spaced frames over the whole clip, 960 px wide, cropped to the exhibit image ratio (16:10)
    const fps = FRAMES / duration(`${ORBIT}/${file}`);
    ff([
      "-i", `${ORBIT}/${file}`,
      "-vf", `fps=${fps.toFixed(4)},scale=960:-2,crop=960:600`,
      "-frames:v", String(FRAMES),
      "-c:v", "libwebp", "-quality", "72",
      `${dir}/frame_%03d.webp`,
    ]);
    const frames = readdirSync(dir).filter((f) => f.endsWith(".webp"));
    const biggest = Math.max(...frames.map((f) => kb(`${dir}/${f}`)));
    const data = JSON.parse(readFileSync(json, "utf8"));
    data.orbitFrames = frames.length;
    writeFileSync(json, JSON.stringify(data, null, 2) + "\n");
    console.log(`${biggest > 40 ? "⚠" : "✓"} ${dir}: ${frames.length} frames (max ${biggest} KB), orbitFrames set in ${json}`);
  }
}
