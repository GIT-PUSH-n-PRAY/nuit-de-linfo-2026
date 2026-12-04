---
name: greenskill-analyser
description: Eco-design code audit. Finds and fixes code that wastes CPU, GPU, memory, I/O or network, then measures the gain. Covers string concatenation in loops, web-service/HTTP/DB calls inside loops (N+1), new HttpClient per call, multiple enumeration, render loops that never idle, per-frame allocations, low FPS in three.js/react-three-fiber, undisposed GPU resources, polling, unthrottled listeners, heavy bundles, uncached or oversized assets. Use when the user asks to reduce the consumption, footprint, energy, CO2 or resource use of code; to make code greener, lighter, faster or more frugal; to optimise performance, memory or FPS; for éco-conception, sobriété numérique, Green IT or RGESN; in French "réduire la consommation", "consommer moins", "optimiser", "plus léger", "plus sobre"; or runs /greenskill-analyser. Also N+1 SQL queries, SELECT *, filters that can't use an index. Works on C#, JavaScript/TypeScript (React, three.js), Python, PHP, SQL and web assets.
argument-hint: "[path] (default: changed files, else src/)"
---

# GreenSkill Analyser

Find resource waste, confirm it, fix it with the smallest diff, prove the gain. The skill must be frugal itself: a cheap scanner runs first, and you read only the lines it points to.

## Workflow

1. **Scope.** Use the path the user gave. Otherwise: files changed on the branch (`git diff --name-only main...HEAD`), else `src/`. Note the languages present.
2. **Scan.** Run:
   ```
   python "${CLAUDE_SKILL_DIR}/scripts/scan.py" <path> --out greenskill-findings.json
   ```
   (If `CLAUDE_SKILL_DIR` is not set, the script is at `.claude/skills/greenskill-analyser/scripts/scan.py`.)
   Do **not** read the whole repository first. Read only the files and lines the scan reports.
   The scan ends with a token estimate: what reading the candidates' context will cost, against reading every file. On a large project (hundreds of candidates), start with `--severity high` and keep the rest for a later pass; the scan then lists the files with the most high-severity candidates: start with those that run often (exports, imports, API handlers, scheduled jobs).
3. **Confirm in context.** For each finding, read about 30 lines around it and classify it as **CONFIRMED**, **FALSE POSITIVE** or **NEEDS MEASURE**. Use the pattern sheet for its ID:
   - `GS-CS-*` → [references/patterns-csharp.md](references/patterns-csharp.md)
   - `GS-JS-*` and `GS-3D-*` → [references/patterns-js.md](references/patterns-js.md)
   - `GS-PY-*` → [references/patterns-python.md](references/patterns-python.md)
   - `GS-PHP-*` → [references/patterns-php.md](references/patterns-php.md)
   - `GS-SQL-*` → [references/patterns-sql.md](references/patterns-sql.md)
   - `GS-AS-*` → [references/patterns-web-assets.md](references/patterns-web-assets.md)
   Each sheet lists the false-positive traps. Check them before you confirm.
4. **Look beyond the scanner.** A regex can't see everything. In the hot paths you opened (render loops, request handlers, loops over collections), check the patterns of the sheet that the scanner marks as "manual". Add what you find with the same IDs.
5. **Rank** by impact: how often it runs (per frame > per request > per click > once) × resource × ease of fix. Skip cold code that runs once, unless the fix is trivial.
6. **Propose fixes.** For each CONFIRMED finding, write the smallest diff that keeps behaviour, and give the expected gain in one line. Don't refactor beyond the pattern. Present the list and **ask before applying** unless the user already asked you to fix.
   For a FALSE POSITIVE you checked, offer to add `// greenskill-ok GS-XX-NN: reason` (or `#` in Python/PHP, `--` in SQL, `{/* */}` in JSX) on the line above: the next scans skip it and count it as accepted, so the audit only shows what is new.
7. **Apply and test.** Apply the approved fixes, then run the project's tests, typecheck and lint. If a test breaks, fix or revert that change.
8. **Measure** before and after where you can, following [references/measuring.md](references/measuring.md): micro-benchmark, allocations, request count, bundle size, FPS and draw calls, Lighthouse or EcoIndex. Ready-to-copy harnesses for C#, JavaScript and Python are in [scripts/bench_template/](scripts/bench_template/).
9. **Report.** Write `GREENSKILL_REPORT.md` from [templates/report.md](templates/report.md), including the cost of the audit in tokens against the measured gain, and whether the fix pays back. The scan's estimate counts only what you read; give the measured total when you can (`/cost` in the session, or `usage` and `total_cost_usd` from `claude -p --output-format json`), which also counts the instructions and the conversation re-sent at each turn.

## Rules

- Behaviour must not change. If you're unsure a fix is safe, report the finding and don't apply it.
- Real numbers only. If you didn't measure, write "not measured" or "estimated (reason)". Never invent a gain.
- Visual quality in 3D scenes: prefer **adaptive** fixes (lower the cost only when the device struggles) over permanent cuts, unless the user asks for it.
- Keep diffs minimal and local, and match the code style around them.
- The scanner only points. It never decides alone: a candidate becomes a finding once you have read its context.
- Each finding cites its ID, file:line, resource (CPU, GPU, RAM, I/O, network) and the matching Green IT / RGESN good practice from the sheet.
