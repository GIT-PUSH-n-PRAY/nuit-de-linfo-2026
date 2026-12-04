"""Packs .claude/skills/greenskill-analyser into public/greenskill-analyser.zip (served on the site).
Cross-platform reproducible: fixed UNIX ZipInfo metadata, LF line endings, and sorted entries.
    python scripts/greenskill-zip.py                 (writes public/greenskill-analyser.zip)
    python scripts/greenskill-zip.py --check [path]  (verifies archive entries & metadata without mutating)"""
import os
import sys
import zipfile

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
SKILL = os.path.join(ROOT, ".claude", "skills", "greenskill-analyser")
OUT = os.path.join(ROOT, "public", "greenskill-analyser.zip")

DATE_TIME = (2026, 12, 4, 0, 0, 0)
CREATE_SYSTEM = 3  # UNIX (ZipInfo defaults to 0 on win32 and 3 on linux)
EXTERNAL_ATTR = 0o644 << 16


def collect_entries() -> list[tuple[str, bytes]]:
    entries: list[tuple[str, bytes]] = []
    for d, dirs, names in os.walk(SKILL):
        dirs[:] = sorted(x for x in dirs if x != "__pycache__")
        for n in sorted(names):
            if n.endswith(".pyc"):
                continue
            p = os.path.join(d, n)
            rel = "greenskill-analyser/" + os.path.relpath(p, SKILL).replace(os.sep, "/")
            with open(p, "rb") as f:
                # greenskill-ok GS-PY-05: small text files, read whole to normalise line endings
                entries.append((rel, f.read().replace(b"\r\n", b"\n")))
    return entries


def check_archive(path: str, expected: list[tuple[str, bytes]]) -> int:
    try:
        with zipfile.ZipFile(path, "r") as z:
            infos = z.infolist()
            actual_names = [i.filename for i in infos]
            expected_names = [name for name, _ in expected]
            if actual_names != expected_names:
                sys.stderr.write(
                    f"{path} entry list mismatch (run python scripts/greenskill-zip.py)\n"
                )
                return 1
            for info, (name, payload) in zip(infos, expected):
                if (
                    info.create_system != CREATE_SYSTEM
                    or info.date_time != DATE_TIME
                    or info.external_attr != EXTERNAL_ATTR
                ):
                    sys.stderr.write(
                        f"{path}:{name} has non-portable ZipInfo metadata "
                        f"(create_system={info.create_system}; run python scripts/greenskill-zip.py)\n"
                    )
                    return 1
                if z.read(name) != payload:
                    sys.stderr.write(
                        f"{path}:{name} content differs from .claude/skills/greenskill-analyser "
                        f"(run python scripts/greenskill-zip.py)\n"
                    )
                    return 1
    except (OSError, zipfile.BadZipFile) as exc:
        sys.stderr.write(f"{path} is unreadable or corrupt: {exc}\n")
        return 1
    return 0


def write_archive(path: str, expected: list[tuple[str, bytes]]) -> None:
    with zipfile.ZipFile(path, "w", zipfile.ZIP_DEFLATED, compresslevel=9) as z:
        for name, payload in expected:
            info = zipfile.ZipInfo(name, date_time=DATE_TIME)
            info.create_system = CREATE_SYSTEM
            info.compress_type = zipfile.ZIP_DEFLATED
            info.external_attr = EXTERNAL_ATTR
            z.writestr(info, payload)
    print(f"{path}: {len(expected)} files, {os.path.getsize(path) / 1024:.0f} KB")


def main(argv: list[str]) -> int:
    expected = collect_entries()
    if len(argv) >= 2 and argv[1] == "--check":
        target = argv[2] if len(argv) >= 3 else OUT
        return check_archive(target, expected)
    target = argv[1] if len(argv) >= 2 else OUT
    write_archive(target, expected)
    return 0


if __name__ == "__main__":
    raise SystemExit(main(sys.argv))
