// GreenSkill demo: measures the "before" (RentReport) and "after" (RentReportGreen) versions.
//   dotnet run -c Release            -> benchmark table
//   dotnet run -c Release -- check   -> verifies both versions produce the same output
using System.Diagnostics;
using Salvia.Loyers;

var tenants = Sample.Tenants(2_000);

// 1) same output
var refCsv = await RentReport.BuildCsvAsync(tenants, new FakeBalanceService(TimeSpan.Zero));
var greenCsv = await RentReportGreen.BuildCsvAsync(tenants, new FakeBalanceService(TimeSpan.Zero));
bool same = refCsv == greenCsv && RentReport.LateSummary(tenants) == RentReportGreen.LateSummary(tenants);
Console.WriteLine($"identical output: {same}");
if (!same) return 1;
if (args.Contains("check")) return 0;

// 2) CPU + allocations, no network latency: string building only
static (double ms, long bytes) Measure(Func<Task> run, int iterations)
{
    run().GetAwaiter().GetResult(); // warm-up (JIT)
    GC.Collect(); GC.WaitForPendingFinalizers(); GC.Collect();
    long before = GC.GetAllocatedBytesForCurrentThread();
    var sw = Stopwatch.StartNew();
    for (int i = 0; i < iterations; i++) run().GetAwaiter().GetResult();
    sw.Stop();
    return (sw.Elapsed.TotalMilliseconds / iterations, (GC.GetAllocatedBytesForCurrentThread() - before) / iterations);
}

var noLatency = new FakeBalanceService(TimeSpan.Zero);
var (msBefore, bytesBefore) = Measure(() => RentReport.BuildCsvAsync(tenants, noLatency), 5);
var (msAfter, bytesAfter) = Measure(() => RentReportGreen.BuildCsvAsync(tenants, noLatency), 5);

// 3) network: 1 ms simulated latency per request, 200 tenants
var few = Sample.Tenants(200);
var slowBefore = new FakeBalanceService(TimeSpan.FromMilliseconds(1));
var slowAfter = new FakeBalanceService(TimeSpan.FromMilliseconds(1));
var sw = Stopwatch.StartNew();
await RentReport.BuildCsvAsync(few, slowBefore);
double netBefore = sw.Elapsed.TotalMilliseconds;
sw.Restart();
await RentReportGreen.BuildCsvAsync(few, slowAfter);
double netAfter = sw.Elapsed.TotalMilliseconds;

Console.WriteLine();
Console.WriteLine("| Measure (2,000 tenants, Release) | Before | After | Gain |");
Console.WriteLine("|---|---|---|---|");
Console.WriteLine($"| CSV build time | {msBefore:F1} ms | {msAfter:F2} ms | x{msBefore / msAfter:F0} |");
Console.WriteLine($"| Memory allocated per CSV | {bytesBefore / 1024.0 / 1024.0:F1} MB | {bytesAfter / 1024.0:F0} KB | x{(double)bytesBefore / bytesAfter:F0} |");
Console.WriteLine($"| Balance web-service calls (200 tenants) | {slowBefore.Calls} | {slowAfter.Calls} | -{100 - slowAfter.Calls * 100.0 / slowBefore.Calls:F1} % |");
Console.WriteLine($"| Wall time, simulated latency per call (Task.Delay 1 ms, ~10 ms on Windows), 200 tenants | {netBefore:F0} ms | {netAfter:F0} ms | x{netBefore / netAfter:F0} |");
return 0;
