// GreenSkill: measures what a visit costs, page by page, for the before/after report.
//   npm run build && npx vite preview --port 4173   (in another terminal)
//   node scripts/greenskill-measure.mjs [label] [baseURL]
// Per page: requests, bytes transferred, JS bytes, CPU time burnt while the visitor does nothing,
// frames drawn per second, and (museum) draw calls. Writes greenskill-measure-<label>.json.
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";

const label = process.argv[2] ?? "run";
const base = process.argv[3] ?? "http://localhost:4173";
const PAGES = ["/portail", "/salles", "/frise", "/?probe"];
// let lazy chunks, models and textures arrive, and shaders compile: 3D pages need longer
const settleMs = (path) => (path === "/portail" || path === "/salles" ? 8000 : 25000);
const IDLE_MS = 10000; // then measure 10 s of a visitor who just looks

const browser = await chromium.launch({
  args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11", "--enable-unsafe-swiftshader"],
});
const rows = [];
for (const path of PAGES) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1 });
  const page = await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send("Network.enable");
  await cdp.send("Network.setCacheDisabled", { cacheDisabled: true });
  await cdp.send("Performance.enable");
  const types = new Map();
  let requests = 0;
  let bytes = 0;
  let jsBytes = 0;
  cdp.on("Network.responseReceived", (e) => types.set(e.requestId, e.type));
  cdp.on("Network.loadingFinished", (e) => {
    requests++;
    bytes += e.encodedDataLength;
    if (types.get(e.requestId) === "Script") jsBytes += e.encodedDataLength;
  });
  const mLoad = Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  await page.goto(base + path, { waitUntil: "load" });
  await page.waitForTimeout(settleMs(path));
  const loadRequests = requests;
  const loadBytes = bytes;

  const metric = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]));
  const m0 = await metric();
  const frames = page.evaluate(
    (ms) =>
      new Promise((done) => {
        let n = 0;
        const t0 = performance.now();
        const gaps = [];
        let last = t0;
        const tick = (t) => {
          n++;
          gaps.push(t - last);
          last = t;
          if (t - t0 < ms) requestAnimationFrame(tick);
          else {
            gaps.sort((a, b) => b - a);
            done({ fps: (n * 1000) / (t - t0), p95: gaps[Math.floor(gaps.length * 0.05)] ?? 0 });
          }
        };
        requestAnimationFrame(tick);
      }),
    IDLE_MS,
  );
  const f = await frames;
  const m1 = await metric();
  const gl = await page.evaluate(() => {
    const m = window.__museum;
    if (!m) return null;
    // count over one whole frame: post-processing passes reset the counter otherwise
    const info = m.gl.info;
    info.autoReset = false;
    info.reset();
    return new Promise((done) =>
      requestAnimationFrame(() =>
        requestAnimationFrame(() => {
          const r = { calls: info.render.calls, triangles: info.render.triangles, geometries: info.memory.geometries, textures: info.memory.textures };
          info.autoReset = true;
          done(r);
        }),
      ),
    );
  });
  const row = {
    page: path,
    requests: loadRequests,
    transferKB: Math.round(loadBytes / 1024),
    jsKB: Math.round(jsBytes / 1024),
    loadCpuMs: Math.round((m0.TaskDuration - (mLoad.TaskDuration ?? 0)) * 1000),
    idleCpuMsPerS: Math.round(((m1.TaskDuration - m0.TaskDuration) * 1000) / (IDLE_MS / 1000)),
    idleScriptMsPerS: Math.round(((m1.ScriptDuration - m0.ScriptDuration) * 1000) / (IDLE_MS / 1000)),
    heapMB: Math.round(m1.JSHeapUsedSize / 1024 / 1024),
    rafFps: Math.round(f.fps),
    p95FrameMs: Math.round(f.p95 * 10) / 10,
    ...(gl ? { drawCalls: gl.calls, triangles: gl.triangles, gpuGeometries: gl.geometries, gpuTextures: gl.textures } : {}),
  };
  rows.push(row);
  console.log(JSON.stringify(row));
  await ctx.close();
}
await browser.close();
writeFileSync(`greenskill-measure-${label}.json`, JSON.stringify({ label, base, date: new Date().toISOString(), rows }, null, 1));
console.table(rows);
