#!/usr/bin/env python3
"""GreenSkill scanner: finds candidate resource-wasting patterns, fast and without dependencies.

It does not decide: it points. Claude then reads only the reported lines and confirms or rejects
each candidate (see SKILL.md). Standard library only, Python 3.8+.

    python scan.py <path> [--out findings.json] [--max-print 40] [--asset-kb 500] [--include-tests]
"""
from __future__ import annotations

import argparse
import ast
import bisect
import json
import os
import re
import sys
import time
import warnings
from dataclasses import asdict, dataclass, field

VERSION = "1.3.0"

SKIP_DIRS = {
    "node_modules", ".git", ".svn", "bin", "obj", "coverage", "test-results", "playwright-report",
    ".next", ".nuxt", ".vercel", ".turbo", ".cache", "__pycache__", ".venv", "venv", ".idea", ".vs",
    ".claude", "packages", "vendor", "dist", "build", "out", "graphify-out",
}
SKIP_PREFIXES = ("dist-", "build-")  # e.g. a dist-before/ kept for a before/after comparison
TEST_DIRS = {"tests", "test", "e2e", "__tests__", "spec"}
BRACE_EXT = {".cs", ".js", ".jsx", ".ts", ".tsx", ".mjs", ".cjs", ".php"}
SQL_EXT = {".sql"}
PY_EXT = {".py"}
STATIC_DIRS = ("public", "static", "wwwroot", "assets")
ASSET_EXT = {".glb", ".gltf", ".hdr", ".exr", ".png", ".jpg", ".jpeg", ".webp", ".avif", ".gif", ".mp3",
             ".wav", ".ogg", ".m4a", ".mp4", ".webm", ".mov", ".ttf", ".otf", ".woff", ".woff2", ".ktx2",
             ".bin", ".svg", ".json", ".pdf"}


@dataclass
class Finding:
    id: str
    title: str
    severity: str  # high | medium | low
    resource: str
    file: str
    line: int
    snippet: str
    note: str = ""


@dataclass
class Report:
    tool: str = "greenskill-analyser/scan.py"
    version: str = VERSION
    root: str = ""
    files_scanned: int = 0
    lines_scanned: int = 0
    duration_ms: float = 0.0
    accepted: int = 0  # findings silenced in the code by a `greenskill-ok` comment
    # token cost of the audit, estimated at 4 characters per token (Claude's tokenizer on code: 3 to 4.5)
    tokens_source: int = 0   # reading every scanned file: what a scan-less audit would cost
    tokens_context: int = 0  # reading the +-30 lines around each candidate: what the skill reads
    tokens_skill: int = 0    # SKILL.md + the pattern sheets the candidates need
    findings: list = field(default_factory=list)


RULES = {
    # id: (title, severity, resource)
    "GS-CS-01": ("String concatenation in a loop", "high", "CPU, RAM (GC)"),
    "GS-CS-02": ("HTTP / web-service call inside a loop", "high", "network, I/O"),
    "GS-CS-03": ("new HttpClient per call", "high", "sockets, RAM"),
    "GS-CS-04": ("Materialising or counting just to test emptiness", "medium", "CPU, RAM"),
    "GS-CS-05": ("Database query inside a loop (N+1)", "high", "DB I/O, network"),
    "GS-CS-06": ("Disposable created without using", "medium", "RAM, handles"),
    "GS-CS-07": ("Regex constructed inside a loop, or compiled again on every call", "medium", "CPU"),
    "GS-CS-08": ("Sync over async: .Result / .Wait() blocks a thread for the whole I/O", "medium", "threads, RAM"),
    "GS-CS-11": ("Awaited call per item inside a loop (one round trip per item)", "high", "network, DB I/O"),
    "GS-CS-12": ("Whole table loaded before filtering (ToList/AsEnumerable, then Where/First/Count)", "high", "DB I/O, RAM"),
    "GS-JS-01": ("Network call inside a loop", "high", "network"),
    "GS-JS-02": ("DOM query or layout read inside a loop / frame", "medium", "CPU (reflow)"),
    "GS-JS-03": ("setInterval polling / timer-driven work", "medium", "CPU, network"),
    "GS-JS-04": ("High-frequency listener without passive / throttle", "medium", "CPU"),
    "GS-JS-05": ("Whole-library import", "medium", "bundle, network"),
    "GS-JS-06": ("String concatenation in a loop", "low", "CPU, RAM"),
    "GS-JS-07": ("Image without lazy loading or dimensions", "medium", "network, CPU (layout)"),
    "GS-JS-08": ("JSON round-trip deep copy", "low", "CPU, RAM"),
    "GS-JS-11": ("Awaited call per item inside a loop (one round trip per item)", "medium", "network, I/O"),
    "GS-3D-01": ("Allocation inside the frame loop", "high", "CPU, RAM (GC), FPS"),
    "GS-3D-02": ("Scene traversal or sort every frame", "high", "CPU, FPS"),
    "GS-3D-03": ("Render loop never idles (no frameloop control)", "medium", "GPU, CPU, battery"),
    "GS-3D-04": ("No adaptive quality / high pixel ratio", "medium", "GPU, FPS"),
    "GS-3D-05": ("GPU resources created without dispose", "medium", "GPU RAM"),
    "GS-PY-01": ("String concatenation in a loop", "high", "CPU, RAM"),
    "GS-PY-02": ("HTTP call inside a loop", "high", "network"),
    "GS-PY-03": ("Database query inside a loop (N+1)", "high", "DB I/O"),
    "GS-PY-04": ("Membership test on a list inside a loop", "medium", "CPU"),
    "GS-PY-05": ("Whole file read into memory", "low", "RAM"),
    "GS-PHP-01": ("Database query inside a loop (N+1)", "high", "DB I/O, network"),
    "GS-PHP-02": ("HTTP / web-service call inside a loop", "high", "network, I/O"),
    "GS-PHP-03": ("Function call in a for-loop condition", "low", "CPU"),
    "GS-PHP-04": ("Linear search (in_array) inside a loop", "medium", "CPU"),
    "GS-SQL-01": ("SELECT * (reads and sends every column)", "medium", "DB I/O, network"),
    "GS-SQL-02": ("Filter that cannot use an index (leading %, function on a column)", "medium", "DB CPU, I/O"),
    "GS-SQL-03": ("Filter or join on a column with no index", "low", "DB CPU, I/O"),
    "GS-SQL-04": ("ORDER BY RAND(): sorts the whole table", "medium", "DB CPU"),
    "GS-AS-01": ("Large static file", "medium", "network, storage"),
    "GS-AS-02": ("Static file referenced nowhere", "low", "storage, network"),
    "GS-AS-03": ("No long cache for static files", "medium", "network"),
    "GS-AS-04": ("Large JS chunk", "medium", "network, CPU (parse)"),
}


class Scanner:
    def __init__(self, root: str, include_tests: bool, asset_kb: int, severity: str = "low"):
        self.min_rank = {"high": 0, "medium": 1, "low": 2}[severity]
        self.root = os.path.abspath(root)
        self.base = self.root if os.path.isdir(self.root) else os.path.dirname(self.root)
        self.include_tests = include_tests
        self.asset_kb = asset_kb
        self.report = Report(root=self.root)
        self.source_text: list[str] = []
        self.any_perf_monitor = False
        self.cur_raw: list[str] = []  # raw lines of the file being scanned (for greenskill-ok)

    # ---------------------------------------------------------------- helpers
    def rel(self, path: str) -> str:
        return os.path.relpath(path, self.base).replace(os.sep, "/")

    def add(self, rid: str, path: str, line: int, snippet: str, note: str = "", severity: str | None = None):
        title, sev, res = RULES[rid]
        # an accepted finding: `// greenskill-ok GS-XX-NN: reason` on the line or the line above
        if line > 0 and self.cur_raw:
            for near in self.cur_raw[max(0, line - 2):line]:
                m = re.search(r"greenskill-ok\b(.*)", near)
                # no ID after the marker: every rule on that line; else only the IDs it names
                if m and (not re.search(r"GS-[A-Z0-9]+-\d+", m.group(1)) or rid in m.group(1)):
                    self.report.accepted += 1
                    return
        self.report.findings.append(
            Finding(rid, title, severity or sev, res, self.rel(path), line, snippet.strip()[:160], note)
        )

    def is_test(self, path: str) -> bool:
        name = os.path.basename(path)
        if re.search(r"\.(test|spec)\.\w+$", name) or name.startswith("test_") or name.endswith("_test.py"):
            return True
        parts = {p.lower() for p in self.rel(path).split("/")[:-1]}
        # .NET puts tests in "Tests" folders and "*.Tests" projects (Nop.Tests, LoyerCalculator.Tests)
        return bool(parts & TEST_DIRS) or any(p.endswith((".tests", ".test", ".unittests", ".integrationtests")) for p in parts)

    @staticmethod
    def is_generated(path: str, text: str) -> bool:
        """Minified or generated output: not the code a person maintains."""
        if re.search(r"\.min\.(js|css)$|\.(g|designer|generated)\.cs$", path):
            return True
        head = text[:400]
        if re.search(r"GENERATED|auto-generated|<auto-generated|@generated|DO NOT EDIT", head, re.I):
            return True
        lines = text.count("\n") + 1
        if len(text) > 20000 and len(text) / lines > 300:
            return True
        # bundler output: one huge line somewhere (a hand-written line is never 3,000 characters)
        return len(text) > 3000 and max(map(len, text.split("\n", 50)[:50])) > 3000

    def files(self):
        if os.path.isfile(self.root):
            yield self.root
            return
        for d, dirs, names in os.walk(self.root):
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS and not x.startswith(".") and not x.startswith(SKIP_PREFIXES)]
            for n in names:
                yield os.path.join(d, n)

    # ---------------------------------------------------------------- run
    def run(self) -> Report:
        t0 = time.perf_counter()
        sources = []
        for path in self.files():
            ext = os.path.splitext(path)[1].lower()
            if ext in BRACE_EXT or ext in PY_EXT or ext in SQL_EXT or ext in {".html", ".htm", ".cshtml", ".razor", ".vue", ".svelte"}:
                try:
                    with open(path, encoding="utf-8", errors="replace") as f:
                        text = f.read()
                except OSError:
                    continue
                self.source_text.append(text)
                if self.is_generated(path, text):
                    continue
                if "PerformanceMonitor" in text or "AdaptiveDpr" in text or "usePerformanceMonitor" in text:
                    self.any_perf_monitor = True
                if not self.include_tests and self.is_test(path):
                    continue
                sources.append((path, ext, text))
        texts = {}
        for path, ext, text in sources:
            texts[self.rel(path)] = text
            self.cur_raw = text.split("\n")
            self.report.files_scanned += 1
            self.report.lines_scanned += text.count("\n") + 1
            if ext in BRACE_EXT:
                self.scan_brace(path, ext, text)
            elif ext in PY_EXT:
                self.scan_python(path, text)
            elif ext in SQL_EXT:
                self.scan_sql_file(path, text)
            if ext in {".html", ".htm", ".jsx", ".tsx", ".cshtml", ".razor", ".vue", ".svelte"}:
                self.scan_img(path, text)
        self.cur_raw = []
        self.scan_assets()
        self.report.duration_ms = round((time.perf_counter() - t0) * 1000, 1)
        # one finding per (rule, line): two regexes may meet the same line
        uniq = {}
        for f in self.report.findings:
            uniq.setdefault((f.id, f.file, f.line), f)
        self.report.findings = list(uniq.values())
        # a large project: keep the most wasteful first (--severity high), the rest for a later pass
        rank = {"high": 0, "medium": 1, "low": 2}
        self.report.findings = [f for f in self.report.findings if rank[f.severity] <= self.min_rank]
        self.estimate_tokens(texts)
        order = {"high": 0, "medium": 1, "low": 2}
        self.report.findings.sort(key=lambda f: (order[f.severity], f.id, f.file, f.line))
        return self.report

    CONTEXT = 30  # lines read on each side of a candidate (SKILL.md step 3)
    SHEETS = {"CS": "patterns-csharp.md", "JS": "patterns-js.md", "3D": "patterns-js.md", "PY": "patterns-python.md",
              "PHP": "patterns-php.md", "SQL": "patterns-sql.md", "AS": "patterns-web-assets.md"}

    def estimate_tokens(self, texts: dict):
        tok = lambda chars: round(chars / 4)
        self.report.tokens_source = tok(sum(len(t) for t in texts.values()))
        windows: dict = {}
        for f in self.report.findings:
            if f.line > 0 and f.file in texts:
                windows.setdefault(f.file, set()).update(range(max(0, f.line - 1 - self.CONTEXT), f.line + self.CONTEXT))
        chars = 0
        for file, idx in windows.items():
            lines = texts[file].split("\n")
            chars += sum(len(lines[i]) + 1 for i in idx if i < len(lines))
        chars += sum(len(f.snippet) + 80 for f in self.report.findings)  # the scan output itself
        self.report.tokens_context = tok(chars)
        here = os.path.dirname(os.path.abspath(__file__))
        docs = [os.path.join(here, "..", "SKILL.md")]
        docs += sorted({os.path.join(here, "..", "references", self.SHEETS[f.id.split("-")[1]]) for f in self.report.findings})
        self.report.tokens_skill = tok(sum(os.path.getsize(d) for d in docs if os.path.isfile(d)))

    # ---------------------------------------------------------------- lexer
    @staticmethod
    def lex(text: str, csharp: bool, php: bool = False):
        """Returns (code, skel): code = comments blanked, strings kept; skel = string contents blanked too.
        Newlines are preserved so line numbers match. JS template literals and ${} nesting are handled;
        an unterminated ' or " string ends at the newline (keeps a stray apostrophe in JSX text local)."""
        code, skel = [], []
        i, n = 0, len(text)
        mode = "code"  # code | line | block | str
        quote = ""
        verbatim = False
        tpl_stack: list[int] = []  # brace depth at which each ${ opened
        depth = 0
        while i < n:
            c = text[i]
            nxt = text[i + 1] if i + 1 < n else ""
            if mode == "code":
                if c == "/" and nxt == "/":
                    mode = "line"; code.append("  "); skel.append("  "); i += 2; continue
                if php and c == "#":
                    mode = "line"; code.append(" "); skel.append(" "); i += 1; continue
                if c == "/" and nxt == "*":
                    mode = "block"; code.append("  "); skel.append("  "); i += 2; continue
                if c in "\"'`" and not (php and c == "`"):
                    mode, quote = "str", c
                    verbatim = csharp and c == '"' and i > 0 and (text[i - 1] == "@" or text[i - 2:i] in ("$@", "@$"))
                    code.append(c); skel.append(c); i += 1; continue
                if c == "{":
                    depth += 1
                elif c == "}":
                    if tpl_stack and depth == tpl_stack[-1]:
                        tpl_stack.pop()
                        mode, quote = "str", "`"
                        code.append(c); skel.append(" "); i += 1; continue
                    depth -= 1
                code.append(c); skel.append(c); i += 1; continue
            if mode == "line":
                if c == "\n":
                    mode = "code"; code.append(c); skel.append(c)
                else:
                    code.append(" "); skel.append(" ")
                i += 1; continue
            if mode == "block":
                if c == "*" and nxt == "/":
                    mode = "code"; code.append("  "); skel.append("  "); i += 2; continue
                code.append(c if c == "\n" else " "); skel.append(c if c == "\n" else " "); i += 1; continue
            # string
            if c == "\\" and not verbatim and nxt:
                code.append(c + nxt if nxt != "\n" else c + nxt); skel.append("  " if nxt != "\n" else " \n"); i += 2; continue
            if c == "\n" and quote != "`" and not verbatim:
                mode = "code"; code.append(c); skel.append(c); i += 1; continue
            if quote == "`" and c == "$" and nxt == "{":
                tpl_stack.append(depth)
                mode = "code"; code.append("${"); skel.append("  "); i += 2; continue
            if c == quote:
                if verbatim and nxt == '"':
                    code.append('""'); skel.append("  "); i += 2; continue
                mode = "code"; code.append(c); skel.append(c); i += 1; continue
            code.append(c); skel.append("\n" if c == "\n" else " "); i += 1
        return "".join(code).split("\n"), "".join(skel).split("\n")

    # ---------------------------------------------------------------- brace languages
    LOOP_HDR = re.compile(r"\b(for|foreach|while)\s*\(|\bdo\s*$|\.(forEach|ForEach)\s*\(|Parallel\.For(Each)?\s*\(")
    ITER_HDR = re.compile(r"\.(map|flatMap|filter|reduce|some|every|find|findIndex|Select|SelectMany|Where|Aggregate)\s*\(")
    FRAME_HDR = re.compile(r"\buseFrame\s*\(|\.setAnimationLoop\s*\(|\bonBeforeRender\s*=")
    # the names a loop binds: what a per-item call passes on (GS-CS-11, GS-JS-11)
    LOOP_VARS = (
        re.compile(r"\bforeach\s*\(\s*(?:var|[\w.<>\[\]?,]+)\s+(\w+)\s+in\b"),  # C#: foreach (var x in ...)
        re.compile(r"\bforeach\s*\(\s*(?:var\s*)?\(([^()]*)\)\s+in\b"),  # C#: foreach (var (a, b) in ...)
        re.compile(r"\bfor\s*(?:await\s*)?\(\s*(?:const|let|var)\s+(\w+|\{[^}]*\}|\[[^\]]*\])\s+(?:of|in)\b"),  # JS: for...of / in
        re.compile(r"\bfor\s*\(\s*(?:var|let|const|int|long|uint|short|byte)\s+(\w+)\s*="),  # for (int i = 0; ...)
        re.compile(r"\.(?:forEach|ForEach|map|flatMap|Select|SelectMany)\s*\(\s*(?:async\s*)?(?:\(([^()]*)\)|(\w+))\s*=>"),
        re.compile(r"Parallel\.ForEach(?:Async)?\s*\([^,]*,\s*(?:async\s*)?(?:\(([^()]*)\)|(\w+))\s*=>"),
    )
    NOT_NAMES = {"var", "const", "let", "int", "long", "string", "async", "await", "ref", "out", "in", "of", "_"}

    def loop_vars(self, h: str) -> frozenset:
        names = set()
        for rx in self.LOOP_VARS:
            for m in rx.finditer(h):
                for g in m.groups():
                    if g:
                        names.update(w for w in re.findall(r"[A-Za-z_$][\w$]*", g) if w not in self.NOT_NAMES)
        return frozenset(names)

    def scan_brace(self, path: str, ext: str, text: str):
        cs = ext == ".cs"
        php = ext == ".php"
        code, skel = self.lex(text, cs, php)
        lines = text.split("\n")
        stack: list[str] = []  # block kinds: loop | iter | frame | block
        saved: list = []  # per open block: the header to resume after it (inline patterns), else None
        loops: list = []  # per open block: (loop id, names it binds) for a loop or an iteration callback, else None
        header = []
        paren = 0
        ctx = []  # per line: (in_loop, in_iter, in_frame, loop names in scope, innermost loop id)
        carry_loop = False
        carry_vars: tuple = (None, frozenset())
        for ln, s in enumerate(skel):
            paren_start = paren
            in_loop_line = carry_loop or "loop" in stack
            in_iter_line = "iter" in stack
            in_frame_line = "frame" in stack
            open_loops = [x for x in loops if x]
            line_vars = frozenset().union(*(x[1] for x in open_loops)) | carry_vars[1]
            line_loop = carry_vars[0] if carry_vars[1] else (open_loops[-1][0] if open_loops else None)
            carry_loop = False
            carry_vars = (None, frozenset())
            opened_here: list = []  # loops opened on this line: a one-line body sees their names
            # a brace-less loop header governs its own line and the next one
            if self.LOOP_HDR.search(s) and "{" not in s:
                in_loop_line = True
                if not s.rstrip().endswith(";"):
                    carry_loop = True
                    carry_vars = (("line", ln), self.loop_vars(s))
                else:  # the whole loop on one line: its body sees the names it binds
                    hv = self.loop_vars(s)
                    if hv:
                        line_vars, line_loop = line_vars | hv, ("line", ln)
            for ch in s:
                if ch == "(":
                    paren += 1
                elif ch == ")":
                    paren = max(0, paren - 1)
                if ch == "{":
                    h = "".join(header)
                    if paren > 0 and re.search(r"[(,:=]\s*$", h):
                        # an object or destructuring pattern inside an argument list, e.g.
                        # useFrame(({ clock }) => {...}): not the body, keep the header for it
                        kind = "block"
                        saved.append(header)
                    else:
                        kind = "frame" if self.FRAME_HDR.search(h) else "loop" if self.LOOP_HDR.search(h) else "iter" if self.ITER_HDR.search(h) else "block"
                        saved.append(None)
                    stack.append(kind)
                    lv = self.loop_vars(h) if kind == "loop" else frozenset()  # not map/Select: usually concurrent
                    loops.append((("block", ln, len(stack)), lv) if lv else None)
                    if lv:
                        opened_here.append(loops[-1])
                    header = []
                    in_loop_line = in_loop_line or kind == "loop"
                    in_iter_line = in_iter_line or kind == "iter"
                    in_frame_line = in_frame_line or kind == "frame"
                elif ch == "}":
                    if stack:
                        stack.pop()
                        loops.pop()
                        prev = saved.pop()
                        header = prev + ["{}"] if prev is not None else []
                    else:
                        header = []
                elif ch == ";" and paren == 0:
                    header = []
                else:
                    header.append(ch)
            header.append(" ")
            # code without semicolons: a line that closes all its parentheses and does not continue
            # (`useFrame((s, d) => (x += d))`) ends its statement, so it is no header for the next line
            if paren == paren_start and s.strip() and not re.search(r"(=>|[({\[,+\-*/?:=&|.])\s*$", s) and not self.LOOP_HDR.search(s):
                header = []
            if len(header) > 2000:
                header = header[-2000:]
            if opened_here:
                line_vars = line_vars.union(*(x[1] for x in opened_here))
                line_loop = opened_here[-1][0]
            ctx.append((in_loop_line, in_iter_line, in_frame_line, line_vars, line_loop))
        if cs:
            self.rules_cs(path, code, lines, ctx)
        elif php:
            self.rules_php(path, code, lines, ctx)
        else:
            self.rules_js(path, code, lines, ctx, text)
        self.sql_in_code(path, code, lines)

    def rules_php(self, path, code, lines, ctx):
        for i, c in enumerate(code):
            in_loop = ctx[i][0] or ctx[i][1]
            ln = i + 1
            raw = lines[i] if i < len(lines) else c
            if in_loop:
                if re.search(r"->(query|prepare|execute|exec)\s*\(|\b(mysqli_query|mysql_query|pg_query|pg_query_params|sqlsrv_query)\s*\(|\bDB::(select|table|statement)\s*\(|::(find|findOrFail|where|firstWhere)\s*\(", c):
                    self.add("GS-PHP-01", path, ln, raw)
                if re.search(r"\bcurl_exec\s*\(|\bfile_get_contents\s*\(\s*([\"']https?:|\$\w*(url|uri|endpoint|api))|\bHttp::(get|post|put|patch|delete)\s*\(|->(request|get|post)\s*\(\s*[\"'](GET|POST|https?:)", c, re.I):
                    self.add("GS-PHP-02", path, ln, raw)
                if re.search(r"\b(in_array|array_search)\s*\(", c):
                    self.add("GS-PHP-04", path, ln, raw)
            if re.search(r"\bfor\s*\([^;]*;[^;]*\b(count|sizeof|strlen|mb_strlen)\s*\(", c):
                self.add("GS-PHP-03", path, ln, raw)

    # ---------------------------------------------------------------- SQL
    SELECT_STAR = re.compile(r"\bSELECT\s+(DISTINCT\s+)?(\w+\.)?\*\s*(FROM\b|$)", re.I)
    NON_SARGABLE = re.compile(r"\bLIKE\s+(N?'%|CONCAT\s*\(\s*'%'|'%'\s*\|\|)|\b(WHERE|AND|OR|ON)\s+(LOWER|UPPER|YEAR|MONTH|DAY|DATE|CAST|CONVERT|SUBSTRING|SUBSTR|TRIM|LEFT|COALESCE|ISNULL)\s*\(\s*(\w+\.)?\w+", re.I)
    RAND_ORDER = re.compile(r"\bORDER\s+BY\s+(RAND|RANDOM|NEWID)\s*\(", re.I)

    def sql_line(self, path, ln, line, raw):
        if self.SELECT_STAR.search(line) and not re.search(r"\bEXISTS\s*\(\s*SELECT\s+\*", line, re.I):
            self.add("GS-SQL-01", path, ln, raw)
        if self.NON_SARGABLE.search(line):
            self.add("GS-SQL-02", path, ln, raw)
        if self.RAND_ORDER.search(line):
            self.add("GS-SQL-04", path, ln, raw)

    def sql_in_code(self, path, code, lines):
        """SQL written as string literals inside C#, JS/TS, PHP or Python code."""
        for i, c in enumerate(code):
            if "SELECT" in c.upper() or "ORDER" in c.upper() or "LIKE" in c.upper():
                if re.search(r"\b(SELECT|LIKE|ORDER\s+BY)\b", c):  # SQL keywords are written in capitals in code
                    self.sql_line(path, i + 1, c, lines[i] if i < len(lines) else c)

    def scan_sql_file(self, path: str, text: str):
        # blank comments, keep newlines so offsets map to lines
        t = re.sub(r"/\*.*?\*/", lambda m: re.sub(r"[^\n]", " ", m.group(0)), text, flags=re.S)
        t = re.sub(r"--[^\n]*", lambda m: " " * len(m.group(0)), t)
        lines = text.split("\n")
        for i, line in enumerate(t.split("\n")):
            self.sql_line(path, i + 1, line, lines[i])
        if not re.search(r"\bCREATE\s+TABLE\b", t, re.I):
            return  # no schema in this file: can't tell which columns are indexed
        indexed = set()
        for m in re.finditer(r"\bCREATE\s+(UNIQUE\s+)?INDEX\b[^;(]*\(\s*\"?(\w+)", t, re.I):
            indexed.add(m.group(2).lower())
        for m in re.finditer(r"\b(PRIMARY\s+KEY|UNIQUE)\s*\(\s*\"?(\w+)", t, re.I):
            indexed.add(m.group(2).lower())
        for m in re.finditer(r"^\s*\"?(\w+)\"?\s+\w[^,\n]*\b(PRIMARY\s+KEY|UNIQUE)\b", t, re.I | re.M):
            indexed.add(m.group(1).lower())
        stop = r"(?=\bGROUP\s+BY\b|\bORDER\s+BY\b|\bLIMIT\b|\bHAVING\b|\bUNION\b|;|$)"
        starts = [0] + [i + 1 for i, ch in enumerate(t) if ch == "\n"]
        first: dict = {}  # column -> (line, uses): one finding per column and file, not one per query
        for m in re.finditer(r"\b(WHERE|ON)\b([^;]{0,2000}?)" + stop, t, re.I):
            clause, start = m.group(2), m.start(2)
            for c in re.finditer(r"(?<![:@$'\w])(?:\w+\.)?([A-Za-z_]\w*)\s*(=|<>|!=|>=|<=|>|<|\bIN\b|\bBETWEEN\b|\bLIKE\b)", clause, re.I):
                col = c.group(1).lower()
                if col in indexed or col in ("and", "or", "not", "null", "where", "on", "select", "exists", "case", "when", "then", "else"):
                    continue
                if col in first:
                    first[col][1] += 1
                else:
                    first[col] = [bisect.bisect_right(starts, start + c.start()), 1]
        for col, (ln, uses) in sorted(first.items(), key=lambda x: x[1][0]):
            more = f", {uses} uses in this file" if uses > 1 else ""
            self.add("GS-SQL-03", path, ln, lines[ln - 1], note=f"no index starts with '{col}' in this file's schema{more}")

    def rules_cs(self, path, code, lines, ctx):
        str_vars = set()
        for c in code:
            for m in re.finditer(r"\b(?:string|String)\s+(\w+)\s*=|\bvar\s+(\w+)\s*=\s*\$?@?\"", c):
                str_vars.add(m.group(1) or m.group(2))
        per_item: dict = {}  # GS-CS-11: loop id -> [first line, its text, the per-item calls]
        for i, c in enumerate(code):
            in_loop, in_iter, _, lvars, lid = ctx[i]
            ln = i + 1
            raw = lines[i] if i < len(lines) else c
            io_hit = False
            if in_loop:
                m = re.search(r"\b(\w+)\s*\+=\s*(.*)", c)
                if m and (m.group(1) in str_vars or '"' in m.group(2)):
                    self.add("GS-CS-01", path, ln, raw)
                else:
                    m = re.search(r"\b(\w+)\s*=\s*\1\s*\+", c)
                    if m and (m.group(1) in str_vars or '"' in c):
                        self.add("GS-CS-01", path, ln, raw)
                if re.search(r"\.(Get|Post|Put|Patch|Delete|Send)Async\s*\(|\.(GetFromJson|PostAsJson|PutAsJson|GetString|GetByteArray|GetStream)Async\s*\(|\bDownload(String|Data)(TaskAsync)?\s*\(|WebRequest\.Create\s*\(|\bclient\.Execute(Async)?\s*\(", c):
                    self.add("GS-CS-02", path, ln, raw)
                    io_hit = True
                if re.search(r"\.(Find|FindAsync|FirstOrDefault|FirstOrDefaultAsync|SingleOrDefault|SingleOrDefaultAsync|ToListAsync|CountAsync|AnyAsync|ExecuteReader|ExecuteReaderAsync|ExecuteScalar|ExecuteScalarAsync|ExecuteNonQuery|ExecuteNonQueryAsync|Query|QueryAsync|QueryFirst\w*)\s*\(", c) and re.search(r"\b(_?db|_?context|_?ctx|\w*Context|\w*Repository|_?repo|cmd|command|_?conn(ection)?)\b", c, re.I):
                    self.add("GS-CS-05", path, ln, raw)
                    io_hit = True
                if re.search(r"\bnew\s+(SqlCommand|NpgsqlCommand|MySqlCommand)\s*\(", c):
                    self.add("GS-CS-05", path, ln, raw)
                    io_hit = True
                if re.search(r"\bnew\s+Regex\s*\(|\bRegex\.(IsMatch|Match|Matches|Replace|Split)\s*\(\s*\w+\s*,\s*\w+[^\"]*$", c):
                    self.add("GS-CS-07", path, ln, raw)
            elif re.search(r"\b(?:var|Regex)\s+\w+\s*=\s*new\s+Regex\s*\(", c) \
                    and "RegexOptions.Compiled" in c + " " + (code[i + 1] if i + 1 < len(code) else "") \
                    and not re.search(r"\b(static|readonly|const|private|public|protected|internal)\b", c):
                # a compiled regex built on every call: .NET generates and JIT-compiles IL each time (nopCommerce's Tokenizer)
                self.add("GS-CS-07", path, ln, raw, note="RegexOptions.Compiled rebuilt on every call", severity="high")
            # sync over async: the thread blocks for the whole I/O (nopCommerce's thumbnails, under a mutex)
            if re.search(r"\w+Async\s*\([^;]*?\)\s*\.\s*(Result\b|Wait\s*\(\s*\)|GetAwaiter\s*\(\s*\)\s*\.\s*GetResult\s*\()", c):
                self.add("GS-CS-08", path, ln, raw)
            # an awaited call that passes on the loop's item: one round trip per item, whatever the service
            # hides behind it (a web service, a database). Salvia's example n°2, and nopCommerce's export N+1
            if lvars and lid is not None and not io_hit and "await" in c:
                alt = "|".join(map(re.escape, sorted(lvars)))
                names = re.compile(r"\b(" + alt + r")\b")
                by_id = re.compile(r"\b(" + alt + r")\??\.\w*Id\b|\b(" + alt + r")Id\b")
                for m in re.finditer(r"\bawait\s+[^;]*?\b(\w+Async)\s*(?:<[^>()]*>)?\s*\(", c):
                    if self.CS_NOT_IO.match(m.group(1)) or not names.search(c, m.end()):
                        continue
                    entry = per_item.setdefault(lid, [ln, raw, [], False])
                    if m.group(1) not in entry[2]:
                        entry[2].append(m.group(1))
                    # one entity fetched per item by its id: the textbook N+1 (high); other per-item calls: medium
                    entry[3] = entry[3] or bool(re.search(r"By\w*Id\w*Async$", m.group(1)) or by_id.search(c, m.end()))
                    break
            # EF Core / LINQ: the whole table comes into memory, then the filter runs in C#
            window = c + " " + (code[i + 1].strip() if i + 1 < len(code) else "")
            if re.search(r"\.(ToList|ToArray|AsEnumerable|ToListAsync|ToArrayAsync)\(\)\)?\s*\.\s*(Where|First|FirstOrDefault|Single|SingleOrDefault|Last|LastOrDefault|Any|Count|Sum|Max|Min|OrderBy|OrderByDescending|Skip|Take)\s*\(", window) \
                    and re.search(r"\b(_?db|_?context|_?ctx|\w*Context|\w*Repository|_?repo)\b|\.Table\b|\bSet<|\bDbSet\b", " ".join(code[max(0, i - 2):i + 1]), re.I) \
                    and re.search(r"\.(ToList|ToArray|AsEnumerable|ToListAsync|ToArrayAsync)\(\)", c):
                self.add("GS-CS-12", path, ln, raw)
            if re.search(r"\bnew\s+HttpClient\s*\(", c) and not re.search(r"\bstatic\b|\breadonly\b|AddSingleton|=>\s*new\s+HttpClient", c):
                self.add("GS-CS-03", path, ln, raw, severity="high" if in_loop else None)
            if re.search(r"\.ToList\(\)\s*\.\s*(Count|Any)\b|\.ToArray\(\)\s*\.\s*(Length|Any)\b|\.Count\(\)\s*(>|!=)\s*0|\.Count\(\)\s*==\s*0|\.Count\(\)\s*>=\s*1", c):
                self.add("GS-CS-04", path, ln, raw)
            m = re.search(r"\bnew\s+(SqlConnection|NpgsqlConnection|MySqlConnection|FileStream|StreamReader|StreamWriter|BinaryReader|BinaryWriter|MemoryStream|Process|HttpResponseMessage|Bitmap)\s*\(", c)
            if m and not re.search(r"\busing\b|\breturn\b|=>", c):
                self.add("GS-CS-06", path, ln, raw, severity="high" if in_loop else None)
        self.emit_per_item("GS-CS-11", path, per_item)

    def emit_per_item(self, rid: str, path: str, per_item: dict):
        """One candidate per loop, on its first per-item call: the fix (load every item at once) is per loop."""
        for first, raw, calls, *by_id in per_item.values():
            more = f" + {len(calls) - 1} more: {', '.join(calls[1:4])}" if len(calls) > 1 else ""
            sev = ("high" if by_id[0] else "medium") if by_id else None
            self.add(rid, path, first, raw, note=f"per-item call {calls[0]}{more}", severity=sev)

    # awaited calls that are no round trip to batch: buffered writers, logs, timers, reads of distinct files
    CS_NOT_IO = re.compile(r"^(Write\w*|Flush\w*|Log\w*|CopyTo\w*|Delay|Yield|WaitAsync|WhenAll|WhenAny|Read(Line|ToEnd|Block|All\w*)?Async|DisposeAsync|MoveNextAsync)$")

    # awaited calls that are not I/O: timers, test steps, dynamic imports
    JS_NOT_IO = re.compile(r"^(sleep|delay|wait\w*|setTimeout|tick|nextTick|act|expect|import|Promise|Promise\.\w+|requestAnimationFrame|page\.\w+|locator\.\w+|\w+\.(click|fill|press|type|hover|waitFor\w*))$")

    def rules_js(self, path, code, lines, ctx, text):
        per_item: dict = {}  # GS-JS-11: loop id -> [first line, its text, the per-item calls]
        for i, c in enumerate(code):
            in_loop, in_iter, in_frame, lvars, lid = ctx[i]
            ln = i + 1
            raw = lines[i] if i < len(lines) else c
            io_hit = False
            if in_loop and re.search(r"\bfetch\s*\(|\baxios(\.\w+)?\s*\(|\$\.(ajax|get|post)\s*\(|\bawait\s+\w*(api|client|http)\w*\.(get|post|put|patch|delete|request)\s*\(", c, re.I):
                self.add("GS-JS-01", path, ln, raw)
                io_hit = True
            if lvars and lid is not None and not io_hit and "await" in c:
                names = re.compile(r"(?<![\w$.])(" + "|".join(map(re.escape, sorted(lvars))) + r")\b")
                for m in re.finditer(r"\bawait\s+(?:new\s+)?([\w$]+(?:\??\.[\w$]+)*)\s*\(", c):
                    callee = m.group(1).replace("?.", ".")
                    if not self.JS_NOT_IO.match(callee) and names.search(c, m.end()):
                        entry = per_item.setdefault(lid, [ln, raw, []])
                        if callee not in entry[2]:
                            entry[2].append(callee)
                        break
            if (in_loop or in_frame) and re.search(r"document\.(querySelector(All)?|getElementById|getElementsBy\w+)\s*\(|\.(offset(Height|Width|Top|Left)|client(Height|Width)|scroll(Height|Width))\b|getBoundingClientRect\s*\(|getComputedStyle\s*\(", c):
                self.add("GS-JS-02", path, ln, raw, severity="high" if in_frame else None)
            if re.search(r"\bsetInterval\s*\(", c):
                m = re.search(r",\s*(\d[\d_]*)\s*\)\s*;?\s*$", c)
                if not m:  # setInterval(() => { ... }, 5000) over several lines
                    for nxt in code[i + 1:i + 40]:
                        m = re.match(r"\s*\}\s*\)?\s*,\s*(\d[\d_]*)\s*\)", nxt)
                        if m or re.match(r"\s*\}\s*\)\s*;?\s*$", nxt):
                            break
                ms = int(m.group(1).replace("_", "")) if m else None
                note = f"interval {ms} ms" if ms else "interval not literal"
                sev = "low" if ms and ms >= 5000 else "high" if ms and ms < 200 else None
                self.add("GS-JS-03", path, ln, raw, note=note, severity=sev)
            m = re.search(r"addEventListener\s*\(\s*[\"'](scroll|resize|wheel|touchmove|touchstart|pointermove|mousemove)[\"']", c)
            if m:
                window = " ".join(code[i:i + 4])
                if "passive" not in window or m.group(1) in ("resize", "pointermove", "mousemove"):
                    if not re.search(r"requestAnimationFrame|throttle|debounce|rafId|raf\b", " ".join(code[i:i + 12])):
                        self.add("GS-JS-04", path, ln, raw, note=m.group(1))
            if re.search(r"^\s*import\s+(\*\s+as\s+)?\w+\s+from\s+[\"'](lodash|moment|underscore|rxjs|jquery|ramda)[\"']|require\(\s*[\"'](lodash|moment|underscore)[\"']\s*\)", c):
                self.add("GS-JS-05", path, ln, raw)
            if in_loop and re.search(r"\b\w+\s*\+=\s*([\"'`]|\w+\s*\+\s*[\"'`])", c):
                self.add("GS-JS-06", path, ln, raw)
            if re.search(r"JSON\.parse\s*\(\s*JSON\.stringify\s*\(", c):
                self.add("GS-JS-08", path, ln, raw, severity="medium" if (in_loop or in_frame) else None)
            if in_frame:
                if re.search(r"\bnew\s+(THREE\.)?(Vector[234]|Color|Matrix[34]|Quaternion|Euler|Box[23]|Sphere|Ray|Raycaster|Plane|Frustum|\w+Geometry|\w+Material|\w*Texture)\s*\(", c):
                    self.add("GS-3D-01", path, ln, raw)
                elif re.search(r"\.clone\s*\(\s*\)|\[\s*\.\.\.|\{\s*\.\.\.\w|\.(map|filter|slice|concat|flatMap)\s*\(|Object\.(keys|values|entries)\s*\(", c):
                    self.add("GS-3D-01", path, ln, raw, severity="medium", note="array/object allocation")
                if re.search(r"\.traverse(Visible)?\s*\(|\.getObjectBy(Name|Property|Id)\s*\(|\.sort\s*\(", c):
                    self.add("GS-3D-02", path, ln, raw)
        self.emit_per_item("GS-JS-11", path, per_item)
        # canvases
        for m in re.finditer(r"<Canvas\b", text):
            ln = text.count("\n", 0, m.start()) + 1
            tag = self.jsx_tag(text, m.start())
            if "frameloop" not in tag:
                self.add("GS-3D-03", path, ln, lines[ln - 1], note="no frameloop prop: renders continuously")
            d = re.search(r"dpr\s*=\s*\{\s*\[\s*[\d.]+\s*,\s*([\d.]+)", tag)
            if d and float(d.group(1)) > 1.5:
                self.add("GS-3D-04", path, ln, lines[ln - 1], note=f"max dpr {d.group(1)}")
            elif not self.any_perf_monitor and "dpr" not in tag:
                self.add("GS-3D-04", path, ln, lines[ln - 1], note="no dpr cap, no PerformanceMonitor/AdaptiveDpr in project")
            elif not self.any_perf_monitor:
                self.add("GS-3D-04", path, ln, lines[ln - 1], severity="low", note="no PerformanceMonitor/AdaptiveDpr in project")
        # disposal: imperative GPU resources in a file that never disposes
        creates = [i for i, c in enumerate(code) if re.search(r"\bnew\s+(THREE\.)?(\w+Geometry|\w+Material|CanvasTexture|DataTexture|VideoTexture|Texture|WebGLRenderTarget)\s*\(", c)]
        if creates and ".dispose(" not in text and "dispose" not in text:
            i = creates[0]
            self.add("GS-3D-05", path, i + 1, lines[i], note=f"{len(creates)} imperative GPU object(s), no dispose() in this file")

    @staticmethod
    def jsx_tag(text: str, start: int) -> str:
        depth, i = 0, start
        while i < len(text) and i < start + 4000:
            ch = text[i]
            if ch == "{":
                depth += 1
            elif ch == "}":
                depth -= 1
            elif ch == ">" and depth == 0 and text[i - 1] != "=":
                return text[start:i + 1]
            i += 1
        return text[start:i]

    def scan_img(self, path: str, text: str):
        for m in re.finditer(r"<img\b", text):
            tag = self.jsx_tag(text, m.start())
            missing = [a for a in ("loading", "width", "height") if not re.search(rf"\b{a}\s*=", tag)]
            if "{...props}" in tag or "{...rest}" in tag:
                continue
            if missing:
                ln = text.count("\n", 0, m.start()) + 1
                self.add("GS-JS-07", path, ln, text.split("\n")[ln - 1], note="missing " + ", ".join(missing))

    # ---------------------------------------------------------------- python (ast)
    def scan_python(self, path: str, text: str):
        try:
            with warnings.catch_warnings():
                warnings.simplefilter("ignore")  # the scanned file's own warnings are not ours to print
                tree = ast.parse(text)
        except SyntaxError:
            return
        lines = text.split("\n")
        scanner = self

        str_names, list_names = set(), set()
        for node in ast.walk(tree):
            if isinstance(node, ast.Assign) and len(node.targets) == 1 and isinstance(node.targets[0], ast.Name):
                v, name = node.value, node.targets[0].id
                if isinstance(v, (ast.JoinedStr,)) or (isinstance(v, ast.Constant) and isinstance(v.value, str)):
                    str_names.add(name)
                if isinstance(v, (ast.List, ast.ListComp)) or (isinstance(v, ast.Call) and isinstance(v.func, ast.Name) and v.func.id == "list"):
                    list_names.add(name)

        def snippet(node):
            return lines[node.lineno - 1] if 0 < node.lineno <= len(lines) else ""

        class V(ast.NodeVisitor):
            def __init__(self):
                self.loop = 0

            def visit_loop(self, node):
                for child in (node.body + node.orelse):
                    self.loop += 1
                    self.visit(child)
                    self.loop -= 1
                if hasattr(node, "iter"):
                    self.visit(node.iter)
                if hasattr(node, "test"):
                    self.visit(node.test)

            visit_For = visit_AsyncFor = visit_While = visit_loop

            def visit_comp(self, node):
                self.loop += 1
                self.generic_visit(node)
                self.loop -= 1

            visit_ListComp = visit_SetComp = visit_DictComp = visit_GeneratorExp = visit_comp

            def visit_FunctionDef(self, node):
                saved, self.loop = self.loop, 0
                self.generic_visit(node)
                self.loop = saved

            visit_AsyncFunctionDef = visit_Lambda = visit_FunctionDef

            def visit_AugAssign(self, node):
                if self.loop and isinstance(node.op, ast.Add) and isinstance(node.target, ast.Name):
                    v = node.value
                    is_str = isinstance(v, ast.JoinedStr) or (isinstance(v, ast.Constant) and isinstance(v.value, str))
                    is_str = is_str or (isinstance(v, ast.BinOp) and any(isinstance(x, (ast.JoinedStr,)) or (isinstance(x, ast.Constant) and isinstance(x.value, str)) for x in (v.left, v.right)))
                    if is_str or node.target.id in str_names:
                        scanner.add("GS-PY-01", path, node.lineno, snippet(node))
                self.generic_visit(node)

            def visit_Call(self, node):
                f = node.func
                name = ""
                if isinstance(f, ast.Attribute):
                    base = f.value.id if isinstance(f.value, ast.Name) else (f.value.attr if isinstance(f.value, ast.Attribute) else "")
                    name = f"{base}.{f.attr}"
                    if self.loop and base in ("requests", "httpx", "session", "s", "client", "http") and f.attr in ("get", "post", "put", "patch", "delete", "request", "head"):
                        scanner.add("GS-PY-02", path, node.lineno, snippet(node))
                    elif self.loop and f.attr in ("execute",) or (self.loop and base == "objects" and f.attr in ("get", "filter")):
                        scanner.add("GS-PY-03", path, node.lineno, snippet(node))
                    elif f.attr in ("read", "readlines") and not node.args and isinstance(f.value, ast.Name) and f.value.id in ("f", "fh", "fp", "file", "infile"):
                        scanner.add("GS-PY-05", path, node.lineno, snippet(node))
                elif isinstance(f, ast.Name):
                    name = f.id
                    if self.loop and f.id in ("urlopen",):
                        scanner.add("GS-PY-02", path, node.lineno, snippet(node))
                self.generic_visit(node)

            def visit_Compare(self, node):
                if self.loop:
                    for op, comp in zip(node.ops, node.comparators):
                        if isinstance(op, (ast.In, ast.NotIn)) and (isinstance(comp, (ast.List,)) and len(comp.elts) > 8 or isinstance(comp, ast.Name) and comp.id in list_names):
                            scanner.add("GS-PY-04", path, node.lineno, snippet(node))
                self.generic_visit(node)

        V().visit(tree)
        self.sql_in_code(path, [("" if l.lstrip().startswith("#") else l) for l in lines], lines)

    # ---------------------------------------------------------------- assets
    def scan_assets(self):
        if not os.path.isdir(self.root):
            return
        corpus = "\n".join(self.source_text)
        # data files can reference assets too
        for d, dirs, names in os.walk(self.root):
            dirs[:] = [x for x in dirs if x not in SKIP_DIRS and not x.startswith(".") and not x.startswith(SKIP_PREFIXES) and x not in STATIC_DIRS]
            for n in names:
                if n.endswith(".json") and n not in ("package.json", "package-lock.json", "tsconfig.json"):
                    if os.path.getsize(os.path.join(d, n)) > 1_000_000:
                        continue  # a data dump (code graph, lockfile), not a place assets are referenced from
                    try:
                        with open(os.path.join(d, n), encoding="utf-8", errors="replace") as f:
                            corpus += f.read(2_000_000)
                    except OSError:
                        pass
        threshold = self.asset_kb * 1024
        has_static = False
        for sd in STATIC_DIRS:
            top = os.path.join(self.root, sd)
            if not os.path.isdir(top):
                continue
            has_static = True
            for d, dirs, names in os.walk(top):
                for n in names:
                    p = os.path.join(d, n)
                    ext = os.path.splitext(n)[1].lower()
                    if ext not in ASSET_EXT:
                        continue
                    size = os.path.getsize(p)
                    stem = os.path.splitext(n)[0]
                    prefix = stem.rsplit("_", 1)[0] if "_" in stem else ""
                    referenced = (n in corpus or (len(stem) > 3 and stem in corpus)
                                  or (len(prefix) > 3 and re.search(re.escape(prefix) + r"[`'\"]", corpus) is not None))
                    if size >= threshold:
                        self.add("GS-AS-01", p, 0, f"{n}: {size / 1024 / 1024:.2f} MB", note="not referenced in source" if not referenced else "")
                    elif not referenced and size >= 20 * 1024 and n not in ("favicon.ico", "robots.txt", "manifest.json", "site.webmanifest", "credits.json"):
                        self.add("GS-AS-02", p, 0, f"{n}: {size / 1024:.0f} KB")
        if has_static:
            cfgs = [os.path.join(self.root, c) for c in ("vercel.json", "netlify.toml", "_headers", os.path.join("public", "_headers"), "web.config", "nginx.conf", "firebase.json", "staticwebapp.config.json")]
            existing = [c for c in cfgs if os.path.isfile(c)]
            cached = False
            for c in existing:
                with open(c, encoding="utf-8", errors="replace") as f:
                    if re.search(r"cache-control|max-age|immutable", f.read(), re.I):
                        cached = True
            if not cached:
                self.add("GS-AS-03", existing[0] if existing else os.path.join(self.root, "public"), 0,
                         "no Cache-Control / max-age rule found in hosting config")
        dist = os.path.join(self.root, "dist", "assets")
        if os.path.isdir(dist):
            for n in os.listdir(dist):
                p = os.path.join(dist, n)
                if n.endswith(".js") and os.path.getsize(p) >= 500 * 1024:
                    self.add("GS-AS-04", p, 0, f"{n}: {os.path.getsize(p) / 1024:.0f} KB")


def main(argv=None):
    ap = argparse.ArgumentParser(description="GreenSkill: scan code for resource-wasting patterns")
    ap.add_argument("path", nargs="?", default=".")
    ap.add_argument("--out", default="greenskill-findings.json", help="JSON output file ('-' for none)")
    ap.add_argument("--max-print", type=int, default=40)
    ap.add_argument("--asset-kb", type=int, default=500, help="large static file threshold in KB")
    ap.add_argument("--include-tests", action="store_true")
    ap.add_argument("--severity", choices=["high", "medium", "low"], default="low",
                    help="lowest severity to report (high: a first pass on a large project)")
    ap.add_argument("--fail-on", choices=["high", "medium", "low"],
                    help="CI: exit with code 1 when a candidate of this severity or worse is found")
    args = ap.parse_args(argv)
    if not os.path.exists(args.path):
        print(f"path not found: {args.path}", file=sys.stderr)
        return 2
    rep = Scanner(args.path, args.include_tests, args.asset_kb, args.severity).run()
    data = asdict(rep)
    if args.out != "-":
        with open(args.out, "w", encoding="utf-8") as f:
            json.dump(data, f, ensure_ascii=False, indent=1)
    counts: dict[str, int] = {}
    for f in rep.findings:
        counts[f.id] = counts.get(f.id, 0) + 1
    accepted = f" ({rep.accepted} accepted with greenskill-ok)" if rep.accepted else ""
    print(f"GreenSkill scan v{VERSION}: {rep.files_scanned} files, {rep.lines_scanned} lines in {rep.duration_ms} ms -> {len(rep.findings)} candidates{accepted}")
    for rid in sorted(counts):
        print(f"  {rid:9} x{counts[rid]:<3} {RULES[rid][0]}")
    if len(rep.findings) > args.max_print:  # a large project: where to start reading
        per_file: dict[str, int] = {}
        for f in rep.findings:
            if f.severity == "high" and f.line:
                per_file[f.file] = per_file.get(f.file, 0) + 1
        top = sorted(per_file.items(), key=lambda x: -x[1])[:8]
        if top:
            print("Files with the most high-severity candidates (start there):")
            for file, n in top:
                print(f"  {n:>4}  {file}")
    for f in rep.findings[: args.max_print]:
        loc = f"{f.file}:{f.line}" if f.line else f.file
        note = f"  [{f.note}]" if f.note else ""
        print(f"[{f.severity:6}] {f.id} {loc}{note}\n          {f.snippet}")
    if rep.findings:
        audit = rep.tokens_context + rep.tokens_skill
        print(f"Token estimate: the skill reads ~{audit:,} tokens (instructions {rep.tokens_skill:,} + context {rep.tokens_context:,})"
              f" instead of ~{rep.tokens_source:,} to read every file ({audit * 100 / max(1, rep.tokens_source + rep.tokens_skill):.1f} %)")
    if len(rep.findings) > args.max_print:
        print(f"... {len(rep.findings) - args.max_print} more in {args.out}")
    if args.out != "-":
        print(f"-> {args.out}")
    if args.fail_on:
        rank = {"high": 0, "medium": 1, "low": 2}
        worst = [f for f in rep.findings if rank[f.severity] <= rank[args.fail_on]]
        if worst:
            print(f"FAIL: {len(worst)} candidate(s) at severity {args.fail_on} or worse"
                  " (review them, then fix or mark them greenskill-ok)", file=sys.stderr)
            return 1
    return 0


if __name__ == "__main__":
    sys.exit(main())
