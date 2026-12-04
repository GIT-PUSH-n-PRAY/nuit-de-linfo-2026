// GreenSkill bench harness (.NET 6+). Add this file to the project, then:
//   var (ms, bytes) = Bench.Measure(() => Before(data));
//   Bench.Compare("CSV, 2,000 tenants", () => Before(data), () => After(data));
// Run in Release: dotnet run -c Release. For publication-grade numbers use BenchmarkDotNet [MemoryDiagnoser].
using System.Diagnostics;

public static class Bench
{
    /// <summary>Median milliseconds per call and bytes allocated per call (current thread).</summary>
    public static (double ms, long bytes) Measure(Action run, int iterations = 50)
    {
        run(); // warm-up (JIT)
        GC.Collect(); GC.WaitForPendingFinalizers(); GC.Collect();
        var times = new double[iterations];
        long before = GC.GetAllocatedBytesForCurrentThread();
        for (int i = 0; i < iterations; i++)
        {
            var sw = Stopwatch.StartNew();
            run();
            times[i] = sw.Elapsed.TotalMilliseconds;
        }
        long bytes = (GC.GetAllocatedBytesForCurrentThread() - before) / iterations;
        Array.Sort(times);
        return (times[iterations / 2], bytes);
    }

    public static void Compare(string name, Action before, Action after, int iterations = 50)
    {
        var (bMs, bBytes) = Measure(before, iterations);
        var (aMs, aBytes) = Measure(after, iterations);
        Console.WriteLine($"| {name} | {bMs:F2} ms, {bBytes / 1024.0:F0} KB | {aMs:F2} ms, {aBytes / 1024.0:F0} KB | x{bMs / aMs:F1} time, x{(double)bBytes / Math.Max(1, aBytes):F0} memory |");
    }
}
