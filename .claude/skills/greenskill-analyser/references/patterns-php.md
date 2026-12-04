# PHP patterns (GS-PHP)

References: Green IT "115 bonnes pratiques" ("Éviter les requêtes SQL à l'intérieur d'une boucle", "Ne pas appeler de fonction dans la déclaration d'une boucle", "Mettre en cache les données calculées souvent utilisées"), RGESN 2024 ("Backend" and "Algorithmie" families).

The scanner flags the patterns marked **auto**. Check the ones marked **manual** yourself in the hot paths you open. SQL written in PHP strings is also checked against [patterns-sql.md](patterns-sql.md).

---

## GS-PHP-01: database query inside a loop: N+1 (auto)
**Why it wastes:** one round trip to the database per item: N times the latency, the parsing and the planning. With 500 tenants, 501 queries instead of 2.

Bad:
```php
foreach ($locataires as $l) {
    $stmt = $db->prepare('SELECT iban FROM comptes WHERE locataire_id = ?');
    $stmt->execute([$l['id']]);
    $ibans[$l['id']] = $stmt->fetchColumn();
}
```
Good:
```php
$ids = array_column($locataires, 'id');
$in  = implode(',', array_fill(0, count($ids), '?'));
$q   = $db->prepare("SELECT locataire_id, iban FROM comptes WHERE locataire_id IN ($in)");
$q->execute($ids);
$ibans = $q->fetchAll(PDO::FETCH_KEY_PAIR);
```
With an ORM: eager loading (`Locataire::with('compte')->get()` in Laravel, `JOIN FETCH` in Doctrine).
**Detect:** `->query(`, `->prepare(`, `->execute(`, `mysqli_query`, `pg_query`, `DB::select`, `Model::find/where` inside `for`/`foreach`/`while`/`array_map`.
**False-positive traps:** a loop over a few fixed items (2–3); a batch job that must commit per row on purpose; `execute()` of a statement prepared **outside** the loop in a bulk insert is still N round trips, but cheap: prefer a multi-row `INSERT ... VALUES (...), (...)`.

## GS-PHP-02: HTTP / web-service call inside a loop (auto)
**Why it wastes:** one network round trip per item (the sponsor's second example), each with DNS, TCP and TLS if connections aren't reused.
Good, in order of preference: a batch endpoint (`/soldes?ids=1,2,3`); a cache (APCu, Redis) for values that rarely change; `curl_multi_*` or Guzzle `Pool` with a concurrency limit (cuts wall time, not request count).
**Detect:** `curl_exec`, `file_get_contents('http…')`, `Http::get`, `$client->request(` inside a loop.
**False-positive traps:** pagination loops that must follow `next` links (fix the page size instead).

## GS-PHP-03: function call in a `for` condition (auto)
**Why it wastes:** `for ($i = 0; $i < count($a); $i++)` calls `count()` on every iteration (Green IT practice "Ne pas appeler de fonction dans la déclaration d'une boucle"). Cheap for arrays, expensive for `strlen` on long strings, a `Countable` object, or a function that queries.
Good: `for ($i = 0, $n = count($a); $i < $n; $i++)`, or simply `foreach`.
**False-positive traps:** the loop body changes the array's size on purpose.

## GS-PHP-04: linear search inside a loop (auto)
**Why it wastes:** `in_array` / `array_search` scan the whole array: O(n·m) for a loop.
Good: build a lookup once: `$set = array_flip($values);` then `isset($set[$x])`: O(1).
**False-positive traps:** a haystack of 3–5 items; `in_array` with `strict` on mixed types where `array_flip` would change keys (floats, booleans).

## GS-PHP-05: string building with `.=` (manual, usually fine)
Unlike C# or Java, PHP appends in place when the string has one reference, so `.=` in a loop is **not** O(n²). Don't flag it. Do flag building a huge string in memory that could be streamed (`echo`/`fwrite` as you go, or a generator), for exports of thousands of rows.

## GS-PHP-06: whole result set in memory (manual)
`fetchAll()` on an export of 100,000 rows holds them all in RAM. Iterate the statement (`while ($row = $stmt->fetch())`), or use an unbuffered query (`PDO::MYSQL_ATTR_USE_BUFFERED_QUERY => false`) and stream the output.

## GS-PHP-07: no opcode or data cache (manual)
Check that OPcache is enabled in production (`opcache.enable=1`) and that values computed on every request (configuration, reference tables) are cached (APCu) rather than reloaded.
