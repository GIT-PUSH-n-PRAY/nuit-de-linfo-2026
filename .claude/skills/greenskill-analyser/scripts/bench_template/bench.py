"""GreenSkill bench harness (Python 3.8+, standard library). Copy next to the code and import compare().

    from bench import compare
    compare("receipts, 500 tenants", lambda: before(data), lambda: after(data), runs=7)

Prints and returns the median time per run and the peak memory, before vs after.
"""
import statistics
import time
import tracemalloc


def _one(fn, runs):
    fn()  # warm-up
    times, peak = [], 0
    for _ in range(runs):
        tracemalloc.start()
        t0 = time.perf_counter()
        fn()
        times.append(time.perf_counter() - t0)
        peak = max(peak, tracemalloc.get_traced_memory()[1])
        tracemalloc.stop()
    return statistics.median(times) * 1000, peak / 1024


def compare(name, before, after, runs=7, **counters):
    b_ms, b_kb = _one(before, runs)
    a_ms, a_kb = _one(after, runs)
    row = {"name": name, "before_ms": round(b_ms, 2), "after_ms": round(a_ms, 2), "speedup": round(b_ms / a_ms, 1),
           "before_peak_kb": round(b_kb), "after_peak_kb": round(a_kb), **counters}
    print(f"| {name} | {row['before_ms']} ms | {row['after_ms']} ms | x{row['speedup']} |")
    return row
