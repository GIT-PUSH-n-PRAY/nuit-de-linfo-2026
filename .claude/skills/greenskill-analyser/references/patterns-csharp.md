# C# / .NET patterns (GS-CS)

References: Microsoft code-analysis performance rules (CA18xx), RGESN 2024 ("Backend" and "Algorithmie" families), Green IT "115 bonnes pratiques" (server side: limit requests, cache, avoid useless processing).

The scanner flags the patterns marked **auto**. Check the ones marked **manual** yourself in the hot paths you open.

---

## GS-CS-01: string concatenation in a loop (auto)
**Why it wastes:** a `string` is immutable. Each `+=` allocates a new string and copies everything so far: O(n²) bytes copied, and the garbage collector has to collect every intermediate copy (CPU and RAM).

Bad:
```csharp
string csv = "";
foreach (var t in tenants)
    csv += t.Name + ";" + t.Rent + "\n";
```
Good:
```csharp
var sb = new StringBuilder(tenants.Count * 32);
foreach (var t in tenants)
    sb.Append(t.Name).Append(';').Append(t.Rent).Append('\n');
string csv = sb.ToString();
// or: string.Join("\n", tenants.Select(t => $"{t.Name};{t.Rent}"))
```
**Detect:** `x += ` where `x` is a string, or `x = x + ...`, inside `for`/`foreach`/`while`.
**False-positive traps:** `+=` on a number (`int total += ...`). A loop with a small fixed bound (2 to 5 iterations). A constant concatenation the compiler folds. Also see CA1834: use `Append(char)` for single characters.

## GS-CS-02: web-service / HTTP call inside a loop (auto)
**Why it wastes:** one network round trip per item. N requests mean N times the latency, the TLS/HTTP overhead, and the server work. It is the sponsor's second example.

Bad:
```csharp
foreach (var t in tenants)
    t.Balance = await http.GetFromJsonAsync<decimal>($"/balance/{t.Id}");
```
Good, in order of preference:
1. A batch endpoint: `POST /balances` with every id, one request.
2. A cache for values that rarely change (`IMemoryCache`, keyed by id, with a TTL).
3. If the API can't batch: run them concurrently with a limit, which cuts wall time but not request count:
```csharp
var balances = await Task.WhenAll(tenants.Select(async t => {
    await gate.WaitAsync(); try { return await http.GetFromJsonAsync<decimal>($"/balance/{t.Id}"); }
    finally { gate.Release(); } }));   // gate = new SemaphoreSlim(8)
```
**Detect:** `GetAsync|PostAsync|SendAsync|GetFromJsonAsync|GetStringAsync|WebClient|HttpWebRequest|RestClient` inside a loop.
**False-positive traps:** a retry loop around one call. Paging through results with a `next` link, which is sequential by nature (then check the page size).

## GS-CS-03: new HttpClient per call (auto)
**Why it wastes:** every instance opens its own connection pool. Sockets stay in TIME_WAIT for minutes after disposal, which can exhaust ports, and every call repeats DNS and the TLS handshake.

Bad: `using var http = new HttpClient();` inside a method called often.
Good: one shared `static readonly HttpClient`, or `IHttpClientFactory` (`services.AddHttpClient<T>()`).
**Detect:** `new HttpClient(` anywhere except a static or singleton field initializer.
**False-positive traps:** a console tool that makes one single request.

## GS-CS-04: multiple enumeration / materialising for nothing (auto, partial)
**Why it wastes:** a LINQ query is re-run on each enumeration (CA1851), and `ToList()` just to call `Count()` or `Any()` allocates a full list.

Bad:
```csharp
var late = tenants.Where(t => t.DaysLate > 30);
if (late.Count() > 0) Notify(late.Count(), late.Sum(t => t.Debt));   // 3 enumerations
if (tenants.ToList().Count > 0) ...
```
Good:
```csharp
var late = tenants.Where(t => t.DaysLate > 30).ToList();   // enumerate once
if (late.Count > 0) Notify(late.Count, late.Sum(t => t.Debt));
if (tenants.Any()) ...
```
**Detect:** `.ToList().Count`, `.ToList().Any`, `.Count() > 0`, `.Count() == 0` (CA1827/CA1829). Repeated enumeration of the same variable needs a manual check.
**False-positive traps:** `Count()` on an `ICollection` is O(1) and harmless, but `Any()` still reads better.

## GS-CS-05: database query inside a loop: N+1 (auto)
**Why it wastes:** one round trip and one query plan per item, instead of one query.

Bad:
```csharp
foreach (var lease in leases)
    lease.Tenant = await db.Tenants.FindAsync(lease.TenantId);
```
Good:
```csharp
var ids = leases.Select(l => l.TenantId).Distinct().ToList();
var byId = await db.Tenants.Where(t => ids.Contains(t.Id)).ToDictionaryAsync(t => t.Id);
foreach (var lease in leases) lease.Tenant = byId[lease.TenantId];
// or with EF navigation properties: db.Leases.Include(l => l.Tenant)
```
**Detect:** `FindAsync|FirstOrDefault|SingleOrDefault|ExecuteReader|ExecuteScalar|SqlCommand|.Where(` on a `db`/`context` object inside a loop.
**False-positive traps:** a query on an in-memory list (LINQ to Objects), not on the DbContext.

## GS-CS-06: disposable not disposed (auto, partial)
**Why it wastes:** file handles, DB connections and streams stay open until the finalizer runs. That holds memory and operating-system handles, and can exhaust the connection pool.

Bad: `var conn = new SqlConnection(cs); conn.Open(); ...` with no dispose.
Good: `using var conn = new SqlConnection(cs);`
**Detect:** `new (SqlConnection|FileStream|StreamReader|StreamWriter|MemoryStream|Process)(` on a line without `using`.
**False-positive traps:** the object is returned or stored in a field, so its owner disposes it later.

## GS-CS-07: Regex built in a loop or compiled per call (auto)
`new Regex(pattern)` in a hot method parses the pattern again each time. With `RegexOptions.Compiled` it is worse: .NET generates and JIT-compiles IL on every call, which costs far more than the match itself. Use a `static readonly Regex` with `RegexOptions.Compiled`, or `[GeneratedRegex]` (.NET 7+).
Real case: nopCommerce `Tokenizer.ReplaceConditionalStatements` (`Nop.Services/Messages/Tokenizer.cs:108-111`) builds two compiled regexes for every e-mail subject and body. The scanner flags it high.
**Detect:** `new Regex(` inside a loop (medium); `var x = new Regex(..., RegexOptions.Compiled)` in a method, not a `static`/`readonly` field (high).
**False-positive traps:** code that runs once (startup, installation, a migration): say so and move on.

## GS-CS-08: sync over async, `.Result` / `.Wait()` (auto, partial)
It blocks a thread-pool thread for the whole I/O, so the server needs more threads (and memory) for the same load, and can deadlock under a lock. Use `await`.
Real case: nopCommerce `PictureService` (`SaveThumbAsync(...).Wait()`, lines 472, 571, 618) and `OrderProcessingService` (`.Result` / `.Wait()` under a named `Mutex`, lines 1700-1712).
**Detect:** `SomethingAsync(...).Result`, `.Wait()` or `.GetAwaiter().GetResult()` on the same line.
**False-positive traps:** a synchronous API the framework imposes (a validator, a Razor helper, `Main` before C# 7.1): note it, propose the async overload if one exists.

## GS-CS-09: reading a whole file to process its lines (manual)
`File.ReadAllText` / `ReadAllLines` on large files loads everything into RAM. Use `File.ReadLines` (lazy) or a `StreamReader`.

## GS-CS-10: logging inside hot loops (manual)
String interpolation runs even when the log level is disabled. Use message templates (`logger.LogDebug("x {Id}", id)`) or `LoggerMessage` source generators, and don't log per item in big loops.

## GS-CS-11: awaited call per item inside a loop: one round trip per item (auto)
**Why it wastes:** the loop waits for one call per item. Behind a service method there is usually a web service or a database: N items mean N round trips, N times the latency, and N times the work on the other side. It is the sponsor's example n°2 when the method wraps a web service, and the classic N+1 when it wraps a query. The scanner can't see what the method does, only that each call passes the loop's item on.

Bad (`examples/csharp/LoyerCalculator/RentReport.cs`):
```csharp
foreach (var t in tenants)
{
    var balance = await service.GetBalanceAsync(t.Id);   // 200 tenants = 200 calls
    ...
}
```
Good: ask once for every item, then look up in memory.
```csharp
var balances = await service.GetBalancesAsync(tenants.Select(t => t.Id));   // 1 call
foreach (var t in tenants) { var balance = balances[t.Id]; ... }
```
Real case: nopCommerce `ExportManager.cs`, `GetCategoryByIdAsync(pc.CategoryId)` per category of each exported product: 6,165 database round trips for 2,000 products, 6 when loaded per batch (`WHERE Id IN (...)`).
**Detect:** inside a `for`/`foreach`/`while`, an `await ...Async(...)` whose arguments use the loop variable. **High** when it fetches one entity by its id (`GetXByIdAsync`, an argument `item.SomethingId`); **medium** otherwise. One candidate per loop: the fix is per loop.
**Read before confirming:** open the called method. If it hits a database or another service, it is CONFIRMED (GS-CS-02 for a web service, GS-CS-05 for a query, same fix). If it only reads an in-memory dictionary, it is a FALSE POSITIVE. A cache in front (nopCommerce's static cache) helps when warm, but every cold cache (restart, first export, expiry) still pays N round trips: confirm, with the cache as context.
**False-positive traps:** a loop over 2 or 3 fixed items. A deliberately sequential loop (rate limit, ordered writes, one transaction per item). Writes to a stream or `XmlWriter` (`WriteStringAsync`: buffered, the scanner skips them).
**Good practice:** RGESN 2024 « Backend » (limit the number of requests per user action); Green IT « 115 bonnes pratiques »: favour batch requests.

## GS-CS-12: whole table loaded before filtering (auto)
**Why it wastes:** `ToList()` or `AsEnumerable()` runs the query **before** the `Where`: every row of the table crosses the network and fills the RAM, then C# throws most of them away. The database index is never used.

Bad:
```csharp
var late = db.Tenants.ToList().Where(t => t.DaysLate > 30);
var first = _productRepository.Table.ToList().First();
```
Good: filter in the query, materialise last.
```csharp
var late = await db.Tenants.Where(t => t.DaysLate > 30).ToListAsync();
var first = await _productRepository.Table.FirstAsync();
```
**Detect:** `.ToList()`, `.ToArray()` or `.AsEnumerable()` followed by `.Where/.First/.Any/.Count/...` on a line that uses a `DbContext`, a repository, `.Table` or a `DbSet`.
**False-positive traps:** a small reference table read once and cached on purpose. A filter EF Core can't translate (then filter on what it can translate first).

