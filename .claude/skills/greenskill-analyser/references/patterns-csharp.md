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

## GS-CS-07: Regex built in a loop or per call (manual)
`new Regex(pattern)` in a hot method recompiles the pattern each time. Use a `static readonly Regex` with `RegexOptions.Compiled`, or `[GeneratedRegex]` (.NET 7+).

## GS-CS-08: sync over async, `.Result` / `.Wait()` (manual)
It blocks a thread-pool thread while it waits, so the server needs more threads for the same load. Use `await`.

## GS-CS-09: reading a whole file to process its lines (manual)
`File.ReadAllText` / `ReadAllLines` on large files loads everything into RAM. Use `File.ReadLines` (lazy) or a `StreamReader`.

## GS-CS-10: logging inside hot loops (manual)
String interpolation runs even when the log level is disabled. Use message templates (`logger.LogDebug("x {Id}", id)`) or `LoggerMessage` source generators, and don't log per item in big loops.
