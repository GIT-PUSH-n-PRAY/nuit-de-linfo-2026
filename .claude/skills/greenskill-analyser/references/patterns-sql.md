# SQL patterns (GS-SQL)

References: Green IT "115 bonnes pratiques" (server side: "Optimiser les requêtes aux bases de données", "Ne se connecter à une base de données que si nécessaire", "Éviter le transfert d'une grande quantité de données pour réaliser un traitement"), RGESN 2024 ("Backend": limit the data processed and transferred).

The scanner checks `.sql` files and SQL written in string literals of C#, JS/TS, PHP and Python. N+1 (a query inside an application loop) is caught by each language's sheet: GS-CS-05, GS-PY-03, GS-PHP-01, GS-JS-01.

---

## GS-SQL-01: `SELECT *` (auto)
**Why it wastes:** reads, transfers and deserialises every column, including large ones (`TEXT`, `BLOB`, JSON) the screen never shows. It also prevents index-only scans, and silently grows when someone adds a column.
Bad: `SELECT * FROM locataires WHERE immeuble_id = 12;`
Good: `SELECT id, nom, lot, loyer FROM locataires WHERE immeuble_id = 12;`
**False-positive traps:** `EXISTS (SELECT * ...)` (skipped by the scanner: nothing is read); `COUNT(*)`; a one-off admin script.

## GS-SQL-02: a filter that cannot use an index (auto)
**Why it wastes:** the database has to read every row (full scan) and compute the expression for each one.
- `LIKE '%dupont%'`: a leading wildcard can't use a B-tree index. Use a prefix search (`LIKE 'dupont%'`), a trigram or full-text index (`pg_trgm`, `FULLTEXT`), or a search engine for real "contains" search.
- A function of the column: `WHERE YEAR(entree_le) = 2025`, `WHERE LOWER(nom) = ...`. Rewrite as a range on the raw column (`entree_le >= '2025-01-01' AND entree_le < '2026-01-01'`), store a normalised column, or create an expression index (`CREATE INDEX ... ON locataires (lower(nom))`).
**False-positive traps:** a small table (a few hundred rows): the full scan is cheaper than the index.

## GS-SQL-03: a filter or join on a column with no index (auto, `.sql` files with their schema)
**Why it wastes:** every `WHERE col = ?` or `JOIN ... ON a.col = b.col` reads the whole table. Foreign keys are **not** indexed automatically in PostgreSQL or SQL Server.
Good: `CREATE INDEX paiements_locataire ON paiements (locataire_id);` For a filter on several columns, one composite index with the most selective equality column first.
**False-positive traps:** each index costs disk and slows every `INSERT`/`UPDATE`: add one only for a query that runs often (a screen, a monthly batch), not for a one-off report. The scanner only sees the schema in the same file: check migrations before you confirm.

## GS-SQL-04: `ORDER BY RAND()` (auto)
**Why it wastes:** computes a random value for every row and sorts the whole table to return one row.
Good: pick a random id range (`WHERE id >= (SELECT MIN(id) + FLOOR(RANDOM() * (MAX(id) - MIN(id) + 1)) ...) ORDER BY id LIMIT 1`), `TABLESAMPLE` (PostgreSQL, SQL Server), or choose the random offset in the application.

## GS-SQL-05: no pagination (manual)
A list screen that loads every row. Use `LIMIT`/`OFFSET`, or keyset pagination (`WHERE id > :last ORDER BY id LIMIT 50`) for deep pages.

## GS-SQL-06: the same query on every request (manual)
Reference data (lists of buildings, rent indexes) reloaded on every page. Cache it in the application with an expiry, or use a materialised view for heavy aggregates refreshed on a schedule.
