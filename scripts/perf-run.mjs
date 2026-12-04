#!/usr/bin/env node
/**
 * Frame-rate runner for the walkable museum (docs/PERF.md). Same method as the portfolio's perf-run:
 * a real, headed Chromium on the GPU chosen per profile, a scripted visit, rAF frame times.
 *
 *   npm run build && npx vite preview --port 4173      (production build: dev mode is not representative)
 *   npm run perf -- [high|low|phone|all] [--url http://localhost:4173] [--seconds 6] [--repeat 3]
 *                   [--uncapped] [--auto] [--json out.json]
 *
 * The visit (one phase = `--seconds` of frames): the rotunda standing still, the rotunda turning,
 * walking into a wing, standing in front of an exhibit, walking back. Per phase: average fps, p95
 * frame time, worst frame, frames over 50 ms, draw calls and triangles of one whole frame.
 *
 * GPU choice on a dual-GPU Windows laptop: Windows picks the adapter per executable from
 * HKCU\Software\Microsoft\DirectX\UserGpuPreferences (GpuPreference=2 high performance, 1 power saving).
 * The script sets it for Playwright's chromium.exe only and checks the WebGL renderer string.
 */
import { execFileSync } from "node:child_process";
import { writeFileSync } from "node:fs";
import { chromium, devices } from "@playwright/test";

const args = process.argv.slice(2);
const opt = (name, fallback) => {
  const i = args.indexOf(`--${name}`);
  return i >= 0 ? args[i + 1] : fallback;
};
const VALUED = ["--url", "--seconds", "--repeat", "--json", "--cpu"];
const BASE = opt("url", "http://localhost:4173");
const SECONDS = Number(opt("seconds", "6"));
const REPEAT = Number(opt("repeat", "1"));
const JSON_OUT = opt("json", null);
const CPU = opt("cpu", null);
// --auto: no ?tier, the device detection and the PerformanceMonitor decide (what a visitor gets)
const AUTO = args.includes("--auto");
// --uncapped: vsync off, so fps = real throughput (a 144 Hz panel snaps frames to 6.9 ms steps)
const UNCAPPED = args.includes("--uncapped");
const which = args.find((a, i) => !a.startsWith("--") && !VALUED.includes(args[i - 1])) ?? "high";

const PROFILES = {
  high: { label: "High · dGPU", gpuPref: 2, tier: "high", context: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 } },
  low: { label: "Low · iGPU, CPU 2×", gpuPref: 1, tier: "medium", cpu: 2, context: { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 1 } },
  phone: {
    label: "Phone · Pixel 7, CPU 6×",
    gpuPref: 1,
    tier: "lite",
    cpu: 6,
    context: { ...devices["Pixel 7"] },
  },
};

const REG_KEY = String.raw`HKCU\Software\Microsoft\DirectX\UserGpuPreferences`;
function setGpuPreference(exe, pref) {
  if (process.platform !== "win32") return;
  try {
    execFileSync("reg", ["add", REG_KEY, "/v", exe, "/t", "REG_SZ", "/d", `GpuPreference=${pref};`, "/f"], { stdio: "ignore" });
  } catch {
    // no registry access: the run goes on with Windows' default adapter (reported below)
  }
}

/** The visit: each step is run in the page before its phase is recorded. */
const PHASES = [
  { name: "rotunde (immobile)", act: "home" },
  { name: "rotunde (tourne)", act: "turn" },
  { name: "aile (marche)", act: "wing" },
  { name: "œuvre (devant)", act: "bay" },
  { name: "retour rotunde", act: "back" },
];

async function measure(key) {
  const p = PROFILES[key];
  setGpuPreference(chromium.executablePath(), p.gpuPref);
  const browser = await chromium.launch({
    headless: false,
    args: ["--use-angle=d3d11", "--ignore-gpu-blocklist", "--disable-backgrounding-occluded-windows", "--disable-renderer-backgrounding", "--disable-background-timer-throttling", ...(UNCAPPED ? ["--disable-gpu-vsync", "--disable-frame-rate-limit"] : [])],
  });
  try {
    const context = await browser.newContext(p.context);
    const page = await context.newPage();
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
    const rate = CPU ? Number(CPU) : p.cpu;
    if (rate && rate > 1) await cdp.send("Emulation.setCPUThrottlingRate", { rate });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));

    const t0 = Date.now();
    await page.goto(`${BASE}/?probe${AUTO ? "" : `&tier=${p.tier}`}`, { waitUntil: "domcontentloaded", timeout: 120_000 });
    // ready = the probe is there and the scene has stopped growing (models, textures, warm-up compiles)
    await page.waitForFunction(() => !!window.__museum, null, { timeout: 120_000, polling: 200 });
    await page.evaluate(
      () =>
        new Promise((done) => {
          const m = window.__museum;
          let last = -1;
          let still = 0;
          const tick = () => {
            let n = 0;
            m.scene.traverse(() => n++);
            still = n === last ? still + 1 : 0;
            last = n;
            if (still >= 6) done(undefined);
            else setTimeout(tick, 500);
          };
          tick();
        }),
    );
    const loadMs = Date.now() - t0;
    await page.waitForTimeout(3000); // late uploads and compiles belong to loading, not to the visit

    const renderer = await page.evaluate(() => {
      const gl = window.__museum.gl.getContext();
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      return ext ? gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) : "unknown";
    });
    const programs0 = await page.evaluate(() => window.__museum.gl.info.programs?.length ?? 0);

    const phases = [];
    for (const ph of PHASES) {
      await page.evaluate((act) => {
        const { nav } = window.__museum;
        const w = nav.plan.wings[1] ?? nav.plan.wings[0];
        if (act === "home") nav.teleport({ x: 0, z: 0, yaw: nav.pose.yaw, pitch: 0 });
        // greenskill-ok GS-JS-03: the perf harness simulates a visitor holding a key, on purpose
        if (act === "turn") window.__turning = setInterval(() => nav.look(0.02, 0), 16);
        if (act === "wing") {
          clearInterval(window.__turning);
          nav.goWing(w.index);
        }
        if (act === "bay") {
          const b = w.bays[Math.floor(w.bays.length / 2)] ?? w.bays[0];
          nav.approach(b.exhibit.id);
        }
        if (act === "back") nav.goHome();
      }, ph.act);
      const r = await page.evaluate(
        (ms) =>
          new Promise((done) => {
            const frames = [];
            const long = [];
            const obs = new PerformanceObserver((l) => l.getEntries().forEach((e) => long.push(Math.round(e.duration))));
            obs.observe({ type: "longtask" });
            const t0 = performance.now();
            let last = t0;
            const tick = (now) => {
              frames.push(now - last);
              last = now;
              if (now - t0 < ms) return requestAnimationFrame(tick);
              obs.disconnect();
              const f = frames.slice(1);
              const total = f.reduce((a, b) => a + b, 0);
              const sorted = [...f].sort((a, b) => a - b);
              // draw calls over one whole frame (post-processing passes reset the counter otherwise)
              const info = window.__museum.gl.info;
              info.autoReset = false;
              info.reset();
              requestAnimationFrame(() =>
                requestAnimationFrame(() => {
                  const calls = info.render.calls;
                  const triangles = info.render.triangles;
                  info.autoReset = true;
                  done({
                    avgFps: (f.length * 1000) / total,
                    p95Ms: sorted[Math.min(f.length - 1, Math.ceil(f.length * 0.95) - 1)],
                    worstMs: sorted.at(-1),
                    hitches: f.filter((x) => x > 50).length,
                    longTasks: long,
                    calls,
                    triangles,
                    programs: info.programs?.length ?? 0,
                  });
                }),
              );
            };
            requestAnimationFrame(tick);
          }),
        SECONDS * 1000,
      );
      phases.push({ name: ph.name, ...r });
    }
    const programs1 = await page.evaluate(() => window.__museum.gl.info.programs?.length ?? 0);
    const step = await page.evaluate(() => document.querySelector("[data-quality-step]")?.getAttribute("data-quality-step") ?? null);
    return { key, label: p.label, renderer, loadMs, phases, programs: [programs0, programs1], step, errors };
  } finally {
    await browser.close();
  }
}

const keys = which === "all" ? Object.keys(PROFILES) : [which];
const results = [];
for (const k of keys) {
  if (!PROFILES[k]) throw new Error(`unknown profile ${k}`);
  const runs = [];
  for (let i = 0; i < REPEAT; i++) {
    process.stdout.write(`measuring ${k} (${i + 1}/${REPEAT})…\n`);
    // greenskill-ok GS-JS-11: the runs must not overlap, or they would measure each other
    runs.push(await measure(k));
  }
  // median run by the worst phase's p95 (a shared laptop has background stalls: one run is noise)
  const worstP95 = (r) => Math.max(...r.phases.map((x) => x.p95Ms));
  runs.sort((a, b) => worstP95(a) - worstP95(b));
  results.push({ ...runs[Math.floor((runs.length - 1) / 2)], runs: runs.length });
}
setGpuPreference(chromium.executablePath(), 1); // leave Playwright's Chromium on the power-saving default

for (const r of results) {
  console.log(`\n${r.label}${AUTO ? " (auto)" : ""}${UNCAPPED ? " uncapped" : ""} · ${r.renderer} · load ${(r.loadMs / 1000).toFixed(1)} s · step ${r.step ?? "-"} · programs ${r.programs.join("→")}`);
  console.log("| phase | fps | p95 | worst (>50 ms) | draw calls | triangles | programs |");
  console.log("| --- | --- | --- | --- | --- | --- | --- |");
  for (const ph of r.phases)
    console.log(
      `| ${ph.name} | ${ph.avgFps.toFixed(0)} | ${ph.p95Ms.toFixed(1)} ms | ${ph.worstMs.toFixed(0)} ms (${ph.hitches}) | ${ph.calls} | ${(ph.triangles / 1000).toFixed(0)}k | ${ph.programs} |`,
    );
  if (r.errors.length) console.log(`page errors: ${r.errors.join(" / ")}`);
}
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(results, null, 2));
