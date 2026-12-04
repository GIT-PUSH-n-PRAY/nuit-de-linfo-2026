// GreenSkill probe: what the exhibit page's 3D inspector costs while the visitor reads.
// node evidence/greenskill/musee/page-oeuvre-sonde.mjs <label> [baseURL]  (vite preview running; writes .perf-tmp/inspector-<label>.json)
import { writeFileSync } from "node:fs";
import { chromium } from "@playwright/test";
const label = process.argv[2] ?? "run";
const base = process.argv[3] ?? "http://localhost:4173";
const PATH = "/expo/webb-2022";
const browser = await chromium.launch({ args: ["--enable-gpu", "--ignore-gpu-blocklist", "--use-angle=d3d11"] });
const rows = [];
for (const [name, reduced, scroll] of [["top, motion", false, false], ["scrolled past, motion", false, true], ["top, reduced motion", true, false]]) {
  const runs = [];
  for (let r = 0; r < 3; r++) {
    const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, reducedMotion: reduced ? "reduce" : "no-preference" });
    await ctx.addInitScript(() => {
      window.__draws = 0;
      for (const P of [WebGLRenderingContext.prototype, WebGL2RenderingContext.prototype])
        for (const k of ["drawElements", "drawArrays", "drawElementsInstanced", "drawArraysInstanced"]) {
          const f = P[k];
          if (f) P[k] = function (...a) { window.__draws++; return f.apply(this, a); };
        }
    });
    const page = await ctx.newPage();
    const cdp = await ctx.newCDPSession(page);
    await cdp.send("Performance.enable");
    await page.goto(base + PATH, { waitUntil: "load" });
    await page.waitForTimeout(12000);
    if (scroll) { await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight)); await page.waitForTimeout(1500); }
    const m = async () => Object.fromEntries((await cdp.send("Performance.getMetrics")).metrics.map((x) => [x.name, x.value]));
    const a = await m(); const d0 = await page.evaluate(() => window.__draws);
    await page.waitForTimeout(10000);
    const b = await m(); const d1 = await page.evaluate(() => window.__draws);
    runs.push({ cpuMsPerS: ((b.TaskDuration - a.TaskDuration) * 1000) / 10, drawsPerS: (d1 - d0) / 10 });
    await ctx.close();
  }
  const med = (k) => runs.map((x) => x[k]).sort((x, y) => x - y)[1];
  rows.push({ scenario: name, cpuMsPerS: Math.round(med("cpuMsPerS")), drawsPerS: Math.round(med("drawsPerS")) });
  console.log(label, rows.at(-1));
}
await browser.close();
writeFileSync(`.perf-tmp/inspector-${label}.json`, JSON.stringify(rows, null, 1));
