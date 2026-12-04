// GreenSkill bench harness (Node 18+). Copy next to the code, import compare(), run with `node`.
//   import { compare } from "./bench.mjs";
//   await compare("export 500 tenants", () => before(data), () => after(data), { runs: 7 });
// Prints and returns the median time per run and the heap growth, before vs after.
export async function compare(name, before, after, { runs = 7, counters = {} } = {}) {
  const one = async (fn) => {
    await fn(); // warm-up (JIT)
    const times = [];
    let heap = 0;
    for (let i = 0; i < runs; i++) {
      globalThis.gc?.(); // node --expose-gc for steadier heap numbers
      const h0 = process.memoryUsage().heapUsed;
      const t0 = performance.now();
      await fn();
      times.push(performance.now() - t0);
      heap = Math.max(heap, process.memoryUsage().heapUsed - h0);
    }
    times.sort((a, b) => a - b);
    return { ms: times[Math.floor(runs / 2)], heapKB: Math.max(0, heap / 1024) };
  };
  const b = await one(before);
  const a = await one(after);
  const row = { name, beforeMs: +b.ms.toFixed(2), afterMs: +a.ms.toFixed(2), speedup: +(b.ms / a.ms).toFixed(1), beforeHeapKB: Math.round(b.heapKB), afterHeapKB: Math.round(a.heapKB), ...counters };
  console.log(`| ${name} | ${row.beforeMs} ms | ${row.afterMs} ms | x${row.speedup} |`);
  return row;
}
