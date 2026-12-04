// The défi Salvia skill's scanner (.claude/skills/greenskill-analyser/scripts/scan.py) on the demo
// code in examples/: every "before" file is flagged with the right IDs, every "after" file is clean,
// and greenskill-ok silences a reviewed line. Skipped when no Python 3 is on the machine.
import { spawnSync } from "node:child_process";
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const SCAN = ".claude/skills/greenskill-analyser/scripts/scan.py";
const python = ["python3", "python"].find((p) => spawnSync(p, ["--version"]).status === 0);

interface Finding { id: string; file: string; line: number }
function scan(path: string): { findings: Finding[]; accepted: number; duration_ms: number } {
  const dir = mkdtempSync(join(tmpdir(), "gs-"));
  try {
    const out = join(dir, "f.json");
    const r = spawnSync(python!, [SCAN, path, "--out", out], { encoding: "utf8" });
    expect(r.status, r.stderr).toBe(0);
    return JSON.parse(readFileSync(out, "utf8"));
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}
const ids = (fs: Finding[], file: string) => [...new Set(fs.filter((f) => f.file.endsWith(file)).map((f) => f.id))].sort();

describe.skipIf(!python)("GreenSkill scanner", () => {
  const { findings } = scan("examples");

  it("flags each waste in the 'before' demos", () => {
    expect(ids(findings, "RentReport.cs")).toEqual(["GS-CS-01", "GS-CS-03", "GS-CS-04", "GS-CS-11"]);
    expect(ids(findings, "balances.mjs")).toEqual(["GS-JS-01", "GS-JS-03"]);
    expect(ids(findings, "quittances.py")).toEqual(["GS-PY-01", "GS-PY-02", "GS-PY-03", "GS-PY-04", "GS-PY-05"]);
    expect(ids(findings, "quittances.php")).toEqual(["GS-PHP-01", "GS-PHP-02", "GS-PHP-03", "GS-PHP-04", "GS-SQL-01"]);
    expect(ids(findings, "loyers.sql")).toEqual(["GS-SQL-01", "GS-SQL-02", "GS-SQL-03", "GS-SQL-04"]);
  });

  it("finds nothing in the fixed versions", () => {
    for (const f of ["RentReportGreen.cs", "balances.green.mjs", "quittances_green.py", "quittances_green.php", "loyers_green.sql"])
      expect(ids(findings, f), f).toEqual([]);
  });

  it("skips a line marked greenskill-ok, for that rule only", () => {
    const dir = mkdtempSync(join(tmpdir(), "gs-ok-"));
    try {
      const src = (mark: string) => `export async function f(ids) {\n  for (const id of ids) {\n    ${mark}\n    await fetch("/x/" + id);\n  }\n}\n`;
      writeFileSync(join(dir, "a.mjs"), src("// greenskill-ok GS-JS-01: three fixed ids"));
      writeFileSync(join(dir, "b.mjs"), src("// greenskill-ok GS-JS-06: another rule"));
      const r = scan(dir);
      expect(r.accepted).toBe(1);
      expect(r.findings.map((f) => `${f.file}:${f.id}`)).toEqual(["b.mjs:GS-JS-01"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("ends a one-line frame callback at the end of its line (code without semicolons)", () => {
    const dir = mkdtempSync(join(tmpdir(), "gs-asi-"));
    try {
      const src = ["const Spin = forwardRef((props, ref) => {", "  useFrame((_, d) => (ref.current.rotation.y += d))", "  return <mesh {...props} />", "})", ""];
      writeFileSync(join(dir, "Spin.jsx"), src.join("\n"));
      expect(scan(dir).findings).toEqual([]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("flags an awaited call per item (N+1), a table loaded before filtering, a regex compiled per call and sync over async", () => {
    const dir = mkdtempSync(join(tmpdir(), "gs-v13-"));
    try {
      const cs = [
        "public class Per {",
        "  public async Task Run(List<Tenant> tenants, IBalanceService s, AppDbContext db) {",
        "    foreach (var t in tenants)",
        "    {",
        "      var b = await s.GetBalanceAsync(t.Id);",
        "      var now = await s.GetServerTimeAsync();",
        "    }",
        "    var late = db.Tenants.ToList().Where(x => x.Late);",
        '    var re = new Regex(@"[0-9]+", RegexOptions.Compiled);',
        "    s.SaveAsync(late).Wait();",
        "  }",
        "}",
        "",
      ];
      const js = ["export async function f(ids, api) {", "  for (const id of ids) {", "    await api.load(id);", "    await api.ping();", "  }", "}", ""];
      writeFileSync(join(dir, "Per.cs"), cs.join("\n"));
      writeFileSync(join(dir, "per.mjs"), js.join("\n"));
      const r = scan(dir).findings.map((f) => `${f.file}:${f.line}:${f.id}`).sort();
      // the calls that ignore the loop item (GetServerTimeAsync, ping) are not flagged
      expect(r).toEqual(["Per.cs:10:GS-CS-08", "Per.cs:5:GS-CS-11", "Per.cs:8:GS-CS-12", "Per.cs:9:GS-CS-07", "per.mjs:3:GS-JS-11"]);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });

  it("stays frugal: the whole museum in a few seconds at most", () => {
    expect(scan("src").duration_ms).toBeLessThan(5000);
  });
});

describe.skipIf(!python)("GreenSkill download", () => {
  it("public/greenskill-analyser.zip is OS-independent and matches the current skill", () => {
    const before = readFileSync("public/greenskill-analyser.zip");
    const r = spawnSync(python!, ["scripts/greenskill-zip.py", "--check"], { encoding: "utf8" });
    expect(r.status, r.stderr).toBe(0);
    expect(readFileSync("public/greenskill-analyser.zip").equals(before)).toBe(true);
  });

  it("rejects a stale or corrupted skill archive in --check mode", () => {
    const dir = mkdtempSync(join(tmpdir(), "gs-zip-"));
    try {
      const bad = join(dir, "stale.zip");
      writeFileSync(bad, "not-a-valid-zip");
      const r = spawnSync(python!, ["scripts/greenskill-zip.py", "--check", bad], { encoding: "utf8" });
      expect(r.status).not.toBe(0);
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
