// Convert raw generated media (from Dreamina/Higgsfield) into web-ready files.
// Put raw files in raw/ named after the exhibit id (e.g. raw/crispr-2012.png, raw/intro.mp4), then:
//   npm run media
// Images → public/media/<id>.webp (1600 px wide, ≤ 300 KB target)
// Videos → public/media/<id>.mp4 (H.264, 1280 px, no audio) + <id>-poster.jpg
// Needs ffmpeg on PATH.
import { existsSync, mkdirSync, readdirSync, statSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { extname, basename } from "node:path";

const RAW = "raw";
const OUT = "public/media";
if (!existsSync(RAW)) {
  console.error(`Put raw images/videos in ./${RAW}/ first.`);
  process.exit(1);
}
mkdirSync(OUT, { recursive: true });

const ff = (args) => execFileSync("ffmpeg", ["-y", "-hide_banner", "-loglevel", "error", ...args], { stdio: "inherit" });
const kb = (f) => Math.round(statSync(f).size / 1024);

for (const file of readdirSync(RAW)) {
  const ext = extname(file).toLowerCase();
  const id = basename(file, ext);
  const src = `${RAW}/${file}`;

  if ([".png", ".jpg", ".jpeg", ".webp"].includes(ext)) {
    const out = `${OUT}/${id}.webp`;
    // quality 78 keeps 1600 px images under ~300 KB; lower it if a file is too big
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
