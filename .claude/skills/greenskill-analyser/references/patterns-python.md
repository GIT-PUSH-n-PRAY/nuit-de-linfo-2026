# Python patterns (GS-PY)

The scanner uses the `ast` module for Python, so loop scope is exact.

## GS-PY-01: `str +=` in a loop (auto)
Each `+=` can copy the whole string (CPython sometimes optimises it in place, but not reliably, and not in other implementations).
Good: collect the parts in a list and call `"".join(parts)`, or use `io.StringIO`.
**False-positive traps:** `+=` on numbers or lists (the scanner skips numeric literals but can't infer every type).

## GS-PY-02: HTTP call inside a loop (auto)
`requests.get/post`, `httpx.get`, `urllib.request.urlopen` per item: N round trips, and without a `Session` a new TCP/TLS connection every time.
Good: a batch endpoint. At least `with requests.Session() as s:` (connection reuse), or `httpx.AsyncClient` + `asyncio.gather` with a semaphore.

## GS-PY-03: database query inside a loop: N+1 (auto)
`cursor.execute(...)` / ORM `.get()` / `.filter()` per item. Use a single `WHERE id IN (...)`, `executemany`, `select_related`/`prefetch_related` (Django) or `selectinload` (SQLAlchemy).

## GS-PY-04: membership test on a list inside a loop (auto)
`if x in some_list` inside a loop is O(n·m). Build a `set` once: O(1) lookups.

## GS-PY-05: reading a whole file to process its lines (auto)
`f.read()` / `f.readlines()` loads everything into RAM. Iterate: `for line in f:`.

## GS-PY-06: regex compiled in a loop (manual)
`re.compile` (or `re.match` with a dynamic pattern) inside a loop. Compile once at module level.
