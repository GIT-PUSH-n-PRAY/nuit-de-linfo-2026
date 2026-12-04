// GreenSkill on nopCommerce (open source, GPL-3.0, https://github.com/nopSolutions/nopCommerce, commit 59c20be):
// the product export (src/Libraries/Nop.Services/ExportImport/ExportManager.cs, GetCategoriesAsync l.289,
// GetManufacturersAsync l.320, GetProductTagsAsync l.376) asks the database, for EACH exported product, for its
// categories, its manufacturers and its tags (GS-CS-05, N+1), then builds "a;b;c;" with string += (GS-CS-01).
//
// This is a reproduction, not nopCommerce itself: the same loop structure, the same ";"-separated output, with
// fake services that count database round trips and cost 1 ms each on a cache miss (nopCommerce caches these
// lookups, so the first export after a restart or a cache clear pays every query). Run:
//   dotnet run -c Release --project examples/opensource/NopExportBench
using System.Diagnostics;
using System.Text;

const int Products = 2_000;
var rnd = new Random(42);
var links = Enumerable.Range(1, Products).ToDictionary(p => p, p => (
    cats: Enumerable.Range(0, 1 + rnd.Next(4)).Select(_ => 1 + rnd.Next(60)).Distinct().ToArray(),
    mans: Enumerable.Range(0, rnd.Next(3)).Select(_ => 1 + rnd.Next(25)).Distinct().ToArray(),
    tags: Enumerable.Range(0, rnd.Next(5)).Select(_ => 1 + rnd.Next(80)).Distinct().ToArray()));
string Name(string kind, int id) => $"{kind} {id}";

// ---------- before: the nopCommerce structure, one product at a time ----------
async Task<string> Before(Db db)
{
    var csv = new StringBuilder();
    foreach (var p in links.Keys)
    {
        string? categoryNames = null;
        foreach (var id in await db.Query(() => links[p].cats))            // GetProductCategoriesByProductIdAsync
        {
            categoryNames += Name("Catégorie", await db.Lookup("cat", id)); // GetCategoryByIdAsync
            categoryNames += ";";
        }
        string? manufacturerNames = null;
        foreach (var id in await db.Query(() => links[p].mans))
        {
            manufacturerNames += Name("Fabricant", await db.Lookup("man", id));
            manufacturerNames += ";";
        }
        string? tagNames = null;
        foreach (var id in await db.Query(() => links[p].tags))
        {
            tagNames += Name("Tag", await db.Lookup("tag", id));
            tagNames += ";";
        }
        csv.Append(p).Append(',').Append(categoryNames).Append(',').Append(manufacturerNames).Append(',').Append(tagNames).Append('\n');
    }
    return csv.ToString();
}

// ---------- after: one query per kind for the whole export, then string.Join ----------
// nopCommerce already has ICategoryService.GetProductCategoryIdsAsync(int[] productIds) for the first one;
// manufacturers and tags would need the same batch method (one WHERE ProductId IN (...) query each).
async Task<string> After(Db db)
{
    var ids = links.Keys.ToArray();
    var cats = await db.Query(() => ids.ToDictionary(p => p, p => links[p].cats));
    var mans = await db.Query(() => ids.ToDictionary(p => p, p => links[p].mans));
    var tags = await db.Query(() => ids.ToDictionary(p => p, p => links[p].tags));
    string Names(string kind, string key, int[] list)
    {
        if (list.Length == 0) return "";
        var sb = new StringBuilder();
        foreach (var id in list) sb.Append(Name(kind, db.LookupCached(key, id))).Append(';');
        return sb.ToString();
    }
    await db.Preload("cat", cats.Values.SelectMany(x => x)); // one IN (...) query per entity type
    await db.Preload("man", mans.Values.SelectMany(x => x));
    await db.Preload("tag", tags.Values.SelectMany(x => x));
    var csv = new StringBuilder();
    foreach (var p in ids)
        csv.Append(p).Append(',').Append(Names("Catégorie", "cat", cats[p])).Append(',')
           .Append(Names("Fabricant", "man", mans[p])).Append(',').Append(Names("Tag", "tag", tags[p])).Append('\n');
    return csv.ToString();
}

var check = await Before(new Db(TimeSpan.Zero)) == await After(new Db(TimeSpan.Zero));
Console.WriteLine($"identical output: {check}");
if (!check) return 1;

// cold cache, 1 ms per database round trip (Task.Delay: ~1-15 ms on Windows, so wall time is an upper bound)
var dbBefore = new Db(TimeSpan.FromMilliseconds(1));
var sw = Stopwatch.StartNew(); await Before(dbBefore); var msBefore = sw.Elapsed.TotalMilliseconds;
var dbAfter = new Db(TimeSpan.FromMilliseconds(1));
sw.Restart(); await After(dbAfter); var msAfter = sw.Elapsed.TotalMilliseconds;

// CPU and allocations, warm cache, no latency
static (double ms, long bytes) Measure(Func<Task> run, int n = 20)
{
    run().GetAwaiter().GetResult();
    GC.Collect(); GC.WaitForPendingFinalizers(); GC.Collect();
    long b0 = GC.GetAllocatedBytesForCurrentThread();
    var s = Stopwatch.StartNew();
    for (int i = 0; i < n; i++) run().GetAwaiter().GetResult();
    return (s.Elapsed.TotalMilliseconds / n, (GC.GetAllocatedBytesForCurrentThread() - b0) / n);
}
var warmB = new Db(TimeSpan.Zero); var warmA = new Db(TimeSpan.Zero);
var (cpuB, allocB) = Measure(() => Before(warmB));
var (cpuA, allocA) = Measure(() => After(warmA));

Console.WriteLine($"\n| nopCommerce product export, {Products:N0} products (reproduction) | Before | After |");
Console.WriteLine("|---|---|---|");
Console.WriteLine($"| Database round trips, cold cache | {dbBefore.RoundTrips:N0} | {dbAfter.RoundTrips:N0} |");
Console.WriteLine($"| Wall time, cold cache, 1 ms per round trip | {msBefore:N0} ms | {msAfter:N0} ms |");
Console.WriteLine($"| CPU time, warm cache | {cpuB:F2} ms | {cpuA:F2} ms |");
Console.WriteLine($"| Memory allocated, warm cache | {allocB / 1024.0:N0} KB | {allocA / 1024.0:N0} KB |");
return 0;

/// <summary>A database behind a cache: a miss is one round trip that costs `latency`.</summary>
class Db(TimeSpan latency)
{
    public int RoundTrips;
    readonly HashSet<string> cached = new();
    async Task Trip() { RoundTrips++; if (latency > TimeSpan.Zero) await Task.Delay(latency); }
    public async Task<T> Query<T>(Func<T> result) { await Trip(); return result(); }
    public async Task<int> Lookup(string kind, int id)
    {
        if (cached.Add($"{kind}{id}")) await Trip();
        return id;
    }
    public async Task Preload(string kind, IEnumerable<int> ids)
    {
        var missing = ids.Distinct().Where(id => cached.Add($"{kind}{id}")).ToList();
        if (missing.Count > 0) await Trip();
    }
    public int LookupCached(string kind, int id) => id;
}
