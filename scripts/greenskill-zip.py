"""Packs .claude/skills/greenskill-analyser into public/greenskill-analyser.zip (served on the site).
Reproducible: fixed timestamps and sorted entries, so the zip only changes when the skill does.
    python scripts/greenskill-zip.py          (tests/greenskill-scan.test.ts checks it is up to date)"""
import os
import zipfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SKILL = os.path.join(ROOT, ".claude", "skills", "greenskill-analyser")
OUT = os.path.join(ROOT, "public", "greenskill-analyser.zip")

entries = []
for d, dirs, names in os.walk(SKILL):
    dirs[:] = sorted(x for x in dirs if x != "__pycache__")
    for n in sorted(names):
        if n.endswith(".pyc"):
            continue
        p = os.path.join(d, n)
        entries.append((os.path.relpath(p, SKILL).replace(os.sep, "/"), p))

with zipfile.ZipFile(OUT, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for rel, p in entries:
        info = zipfile.ZipInfo("greenskill-analyser/" + rel, date_time=(2026, 12, 4, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o644 << 16
        with open(p, "rb") as f:
            # greenskill-ok GS-PY-05: small text files, read whole to normalise line endings
            z.writestr(info, f.read().replace(b"\r\n", b"\n"))
print(f"{OUT}: {len(entries)} files, {os.path.getsize(OUT) / 1024:.0f} KB")
