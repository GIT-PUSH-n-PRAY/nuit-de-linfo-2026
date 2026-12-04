# Measuring before and after

Rule: a number goes in the report only if you measured it, on the same machine, with the same input, before and after. Otherwise write "not measured" or "estimated (reason)".
Run each measurement at least 3 times and report the median. Note the machine (CPU, browser).

| What | Tool | Metric |
|---|---|---|
| C# hot method | Stopwatch harness (below), or BenchmarkDotNet `[MemoryDiagnoser]` | ms/op, bytes allocated |
| C# calls to a service | a counter in the fake/stub service, or an `HttpMessageHandler` that counts | requests per operation |
| JS/TS function | `performance.now()` harness in Node, `node --cpu-prof` | ms/op, `process.memoryUsage().heapUsed` |
| Python function | `timeit`, `tracemalloc` | s/op, peak MB |
| Web page | Lighthouse (CLI or DevTools), Network tab | performance score, KB transferred, request count, TBT, LCP |
| Web page footprint | EcoIndex: `npx @cnumr/eco-index-audit --url=<url> --output=table`, or the browser extension | EcoIndex score/grade, gCO2e, water |
| JS bundle | `npm run build` and the `dist/assets` sizes, gzip size | KB (raw and gzip) per chunk |
| 3D scene | FPS probe (below), `gl.info.render.calls`, `gl.info.memory` | avg FPS, p5 frame time, draw calls, triangles, geometries/textures in memory |

## C# Stopwatch + allocations harness
```csharp
static (double ms, long bytes) Measure(Action run, int iterations = 200) {
    run();                                     // warm-up (JIT)
    GC.Collect(); GC.WaitForPendingFinalizers(); GC.Collect();
    long before = GC.GetAllocatedBytesForCurrentThread();
    var sw = Stopwatch.StartNew();
    for (int i = 0; i < iterations; i++) run();
    sw.Stop();
    return (sw.Elapsed.TotalMilliseconds / iterations,
            (GC.GetAllocatedBytesForCurrentThread() - before) / iterations);
}
```
Run in **Release** (`dotnet run -c Release`).

## Node micro-benchmark
```js
const t0 = performance.now();
for (let i = 0; i < N; i++) fn();
console.log(((performance.now() - t0) / N).toFixed(4), "ms/op");
```

## FPS and draw calls in react-three-fiber
Mount this inside the `<Canvas>` (dev only, behind a `?perf` query flag):
```tsx
function PerfProbe({ seconds = 10 }) {
  const acc = useRef({ frames: 0, t0: 0, worst: [] as number[], last: 0 });
  useFrame(({ gl, clock }) => {
    const a = acc.current, now = clock.elapsedTime;
    if (!a.t0) { a.t0 = now; a.last = now; return; }
    a.worst.push(now - a.last); a.last = now; a.frames++;
    if (now - a.t0 >= seconds) {
      const sorted = a.worst.sort((x, y) => y - x);
      console.info("[perf]", { fps: +(a.frames / (now - a.t0)).toFixed(1),
        p95FrameMs: +(sorted[Math.floor(sorted.length * 0.05)] * 1000).toFixed(1),
        calls: gl.info.render.calls, triangles: gl.info.render.triangles,
        geometries: gl.info.memory.geometries, textures: gl.info.memory.textures });
      a.frames = 0; a.t0 = now; a.worst = [];
    }
  });
  return null;
}
```
Measure the same camera position or path before and after. Also measure with DevTools CPU throttling at 4× to simulate a low-end device. A frame loop that idles shows up as FPS ≈ 0 while still, which is the goal. Measure CPU or GPU usage in the browser's task manager (Shift+Esc in Chrome) for an idle scene.

## Lighthouse on a local build
```
npm run build && npx vite preview --port 4173
npx lighthouse http://localhost:4173/ --only-categories=performance --output=json --output-path=lh.json --chrome-flags="--headless=new"
```
Read `audits["total-byte-weight"]`, `audits["network-requests"]`, `categories.performance.score`.
